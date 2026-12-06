import crypto from 'node:crypto';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function createAuthService(
  db,
  {
    defaultEmail = process.env.ADMIN_EMAIL || 'admin@roopsetu.in',
    defaultPassword = process.env.ADMIN_PASSWORD || 'roopsetu-admin-change-me',
    sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000,
    sessionTtlMs = 7 * 24 * 60 * 60 * 1000,
  } = {}
) {
  const failedAttempts = new Map();

  async function ensureSeedAdmin() {
    const countRow = await db.queryOne('SELECT COUNT(*) AS count FROM users');
    if ((Number(countRow?.count) || 0) === 0) {
      const nowIso = new Date().toISOString();
      await db.execute(
        `INSERT INTO users (id, email, role, password_hash, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          'admin-1',
          defaultEmail.toLowerCase(),
          'admin',
          hashPassword(defaultPassword),
          nowIso,
          nowIso,
        ]
      );
    }
  }

  function signSessionId(sid) {
    const sig = crypto.createHmac('sha256', sessionSecret).update(sid).digest('base64url');
    return `${sid}.${sig}`;
  }

  async function verifySignedToken(token) {
    if (!token || typeof token !== 'string') return null;
    const dotIdx = token.indexOf('.');
    if (dotIdx === -1) return null;
    const sid = token.slice(0, dotIdx);
    const sig = token.slice(dotIdx + 1);
    const expectedSig = crypto
      .createHmac('sha256', sessionSecret)
      .update(sid)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const session = await db.queryOne('SELECT * FROM sessions WHERE sid = $1', [sid]);
    if (!session) return null;
    if (Number(session.expires_at) < Date.now()) {
      await db.execute('DELETE FROM sessions WHERE sid = $1', [sid]);
      return null;
    }
    return {
      sid: session.sid,
      userId: session.user_id,
      email: session.email,
      role: session.role,
    };
  }

  function checkRateLimit(clientKey) {
    const now = Date.now();
    const record = failedAttempts.get(clientKey);
    if (!record) return { allowed: true };
    const recent = record.filter((ts) => now - ts < windowMs);
    if (recent.length === 0) {
      failedAttempts.delete(clientKey);
      return { allowed: true };
    }
    failedAttempts.set(clientKey, recent);
    if (recent.length >= maxAttempts) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true };
  }

  function recordFailure(clientKey) {
    const now = Date.now();
    const recent = (failedAttempts.get(clientKey) || []).filter((ts) => now - ts < windowMs);
    recent.push(now);
    failedAttempts.set(clientKey, recent);
  }

  function clearFailures(clientKey) {
    failedAttempts.delete(clientKey);
  }

  async function login({ email, password, clientKey = 'unknown' }) {
    const rate = checkRateLimit(clientKey);
    if (!rate.allowed) {
      return {
        status: 429,
        retryAfterSec: rate.retryAfterSec,
        error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.`,
      };
    }

    await ensureSeedAdmin();
    const normalizedEmail = String(email || defaultEmail).trim().toLowerCase();
    const pass = String(password || '');

    let user = await db.queryOne('SELECT * FROM users WHERE LOWER(email) = $1', [
      normalizedEmail,
    ]);
    if (!user && normalizedEmail === 'admin') {
      user = await db.queryOne('SELECT * FROM users WHERE id = $1', ['admin-1']);
    }

    if (!user || !verifyPassword(pass, user.password_hash)) {
      recordFailure(clientKey);
      return { status: 401, error: 'Invalid email or password' };
    }

    clearFailures(clientKey);
    const sid = crypto.randomBytes(24).toString('hex');
    const now = Date.now();
    const expiresAt = now + sessionTtlMs;

    await db.execute(
      `INSERT INTO sessions (sid, user_id, email, role, created_at, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [sid, user.id, user.email, user.role, now, expiresAt]
    );

    return {
      status: 200,
      token: signSessionId(sid),
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async function authenticateRequest(req) {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const verified = await verifySignedToken(token);
      if (verified) return verified;
    }

    const cookieHeader = req.headers.cookie || '';
    for (const part of cookieHeader.split(';')) {
      const [rawKey, ...rest] = part.trim().split('=');
      if (rawKey === 'roopsetu_admin_session') {
        const cookieVal = decodeURIComponent(rest.join('='));
        const verified = await verifySignedToken(cookieVal);
        if (verified) return verified;
      }
    }
    return null;
  }

  async function logout(req) {
    const session = await authenticateRequest(req);
    if (session?.sid) {
      await db.execute('DELETE FROM sessions WHERE sid = $1', [session.sid]);
    }
  }

  async function changePassword({ userId, currentPassword, newPassword }) {
    const nextPass = String(newPassword || '');
    if (nextPass.length < 8) {
      return { status: 400, error: 'New password must be at least 8 characters' };
    }

    const user = await db.queryOne('SELECT * FROM users WHERE id = $1', [userId]);
    if (!user) {
      return { status: 404, error: 'User not found' };
    }
    if (!verifyPassword(String(currentPassword || ''), user.password_hash)) {
      return { status: 401, error: 'Current password is incorrect' };
    }

    const newHash = hashPassword(nextPass);
    const nowIso = new Date().toISOString();
    const sid = crypto.randomBytes(24).toString('hex');
    const now = Date.now();
    const expiresAt = now + sessionTtlMs;

    await db.transaction(async (tx) => {
      await tx.execute('UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3', [
        newHash,
        nowIso,
        userId,
      ]);
      await tx.execute('DELETE FROM sessions WHERE user_id = $1', [userId]);
      await tx.execute(
        `INSERT INTO sessions (sid, user_id, email, role, created_at, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sid, user.id, user.email, user.role, now, expiresAt]
      );
    });

    return {
      status: 200,
      token: signSessionId(sid),
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  return {
    ensureSeedAdmin,
    login,
    logout,
    authenticateRequest,
    changePassword,
  };
}

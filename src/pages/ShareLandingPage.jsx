import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { trackVisitOnce } from '../utils/format';
import { useCatalog } from '../context/CatalogContext';
import ProductCard from '../components/storefront/ProductCard';
import Footer from '../components/Footer';

export default function ShareLandingPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const {
    products: catalogProducts,
    setCompareIds,
    setCompareModalOpen,
    savedIds,
    toggleSaveProduct,
    showToast,
  } = useCatalog();

  const catalogRef = useRef(catalogProducts);
  catalogRef.current = catalogProducts;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shareData, setShareData] = useState(null);
  const [sharedProducts, setSharedProducts] = useState([]);

  useEffect(() => {
    let active = true;
    async function resolveShare() {
      setLoading(true);
      setError('');
      try {
        // In Vite dev mode, GET /s/:code isn't served by Node, so track click once here
        const shouldTrack = import.meta.env.DEV;
        const res = await fetch(
          `/api/share/${encodeURIComponent(code)}${shouldTrack ? '?track=1' : ''}`,
          { cache: 'no-store' }
        );
        if (!res.ok) {
          if (active) setError('This shared link has expired or does not exist.');
          return;
        }
        const data = await res.json();
        if (!active) return;
        const share = data.share;
        const items =
          Array.isArray(data.products) && data.products.length > 0
            ? data.products
            : (share?.productIds || [])
                .map((id) => catalogRef.current.find((p) => p.id === id))
                .filter(Boolean);

        if (items.length === 0) {
          setError('The products in this shared link are no longer available.');
          return;
        }

        if (share?.type === 'review' && items[0]) {
          navigate(`/review/${items[0].id}`, { replace: true });
          return;
        }

        if (share?.type === 'compare' && items.length > 0) {
          setCompareIds(items.map((p) => p.id).slice(0, 3));
          setCompareModalOpen(true);
          navigate('/', { replace: true });
          return;
        }

        setShareData(share);
        setSharedProducts(items);
        document.title = `${share?.title || 'Shared Shortlist'} — RoopSetu`;
        trackVisitOnce(`share:${code}`, {
          eventType: 'page_view',
          path: `/s/${code}`,
        });
      } catch {
        if (active) setError('Unable to load this shared link right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    resolveShare();
    return () => {
      active = false;
    };
  }, [code, navigate, setCompareIds, setCompareModalOpen]);

  function handleSaveAll() {
    let added = 0;
    for (const p of sharedProducts) {
      if (!savedIds.includes(p.id)) {
        toggleSaveProduct(p.id);
        added += 1;
      }
    }
    showToast(
      added > 0
        ? `Added ${added} picks to your Saved list`
        : 'All shared picks are already in your Saved list'
    );
  }

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center p-6 bg-canvas">
        <p className="text-xs font-medium text-muted">Opening shared RoopSetu link...</p>
      </main>
    );
  }

  if (error || !shareData) {
    return (
      <>
        <main className="flex-1 flex items-center justify-center p-6 bg-canvas">
          <div className="max-w-md w-full bg-surface rounded-3xl border border-hairline p-8 text-center space-y-4 shadow-xs animate-slide-up">
            <p className="editorial-eyebrow">Link Unavailable</p>
            <h1 className="editorial-h2">Shared link not found</h1>
            <p className="text-sm text-muted leading-relaxed">
              {error || 'This link may have been removed.'}
            </p>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
            >
              Browse All Picks
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-medium text-charcoal hover:text-wine transition-colors"
          >
            <span>&larr;</span>
            <span>Browse Full Storefront</span>
          </Link>
          <Link to="/" className="brand-wordmark text-xl">
            RoopSetu<span className="text-gold">.</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full py-8 sm:py-10 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-surface rounded-3xl border border-hairline p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <p className="editorial-eyebrow">Shared Shortlist</p>
              <h1 className="editorial-h2">
                {shareData.title || `${sharedProducts.length} Curated RoopSetu Picks`}
              </h1>
              <p className="text-xs text-muted">
                Tap any card to read the full honest verdict or compare side by side.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSaveAll}
                className="px-4 py-2 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
              >
                Save All to My Shortlist
              </button>
              <Link
                to="/"
                className="px-4 py-2 rounded-full border border-hairline bg-canvas hover:border-wine/40 text-xs font-medium text-charcoal transition-colors"
              >
                Explore More
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {sharedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

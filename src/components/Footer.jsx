import React from 'react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-hairline bg-surface/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted">
        <div className="flex items-center gap-2">
          <span className="brand-wordmark text-base">
            RoopSetu<span className="text-gold">.</span>
          </span>
          <span>&bull;</span>
          <span>Honest Indian beauty, jewellery &amp; style reviews</span>
        </div>
        <p className="text-center sm:text-right">
          Curated beauty, jewellery &amp; style picks
        </p>
      </div>
    </footer>
  );
}

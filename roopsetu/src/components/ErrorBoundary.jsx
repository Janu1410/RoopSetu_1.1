import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-canvas flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface rounded-3xl border border-hairline p-8 text-center space-y-4 shadow-xs">
            <span className="brand-wordmark text-2xl">
              RoopSetu<span className="text-gold">.</span>
            </span>
            <h1 className="editorial-h2">Something went wrong</h1>
            <p className="text-sm text-muted leading-relaxed">
              We hit an unexpected issue loading this page. Refreshing usually fixes it right away.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
            >
              Return to Storefront
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

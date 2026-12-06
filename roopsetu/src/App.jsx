import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { CatalogProvider } from './context/CatalogContext';
import StorefrontPage from './pages/StorefrontPage';
import EditorialPage from './pages/EditorialPage';
import ShareLandingPage from './pages/ShareLandingPage';
import FloatingCompareBar from './components/storefront/FloatingCompareBar';
import CompareModal from './components/storefront/CompareModal';
import SavedDrawer from './components/storefront/SavedDrawer';
import ShareModal from './components/storefront/ShareModal';
import ToastContainer from './components/ToastContainer';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <CatalogProvider>
          <Routes>
            <Route path="/" element={<StorefrontPage />} />
            <Route path="/review/:id" element={<EditorialPage />} />
            <Route path="/s/:code" element={<ShareLandingPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Global Overlays */}
          <FloatingCompareBar />
          <CompareModal />
          <SavedDrawer />
          <ShareModal />
          <ToastContainer />
        </CatalogProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

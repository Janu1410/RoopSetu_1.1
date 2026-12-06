import React, { useEffect, useState } from 'react';
import { AdminProvider, useAdmin } from './context/AdminContext';
import AdminSidebar from './components/AdminSidebar';
import AdminHeader from './components/AdminHeader';
import AdminOverview from './components/AdminOverview';
import AdminAnalyticsView from './components/AdminAnalyticsView';
import AdminLogin from './components/AdminLogin';
import ChangePasswordModal from './components/ChangePasswordModal';
import AdminProductForm, { INITIAL_FORM_STATE } from './components/AdminProductForm';
import AdminCatalogList from './components/AdminCatalogList';
import ConfirmModal from './components/ConfirmModal';
import ToastContainer from './components/ToastContainer';

const DRAFT_KEY = 'roopsetu_v3_admin_draft';

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...INITIAL_FORM_STATE, ...parsed } : null;
  } catch {
    return null;
  }
}

function isFormDirty(form) {
  return Boolean(
    form.title.trim() ||
      form.brand.trim() ||
      form.articleHeadline.trim() ||
      form.introStory.trim() ||
      form.primaryUrl.trim() ||
      (Array.isArray(form.gallery) && form.gallery.length > 0) ||
      (Array.isArray(form.lookProducts) && form.lookProducts.length > 0)
  );
}

function productToFormState(p, asCopy = false) {
  const why = Array.isArray(p.whyBetter) ? p.whyBetter : [];
  const skipArr = Array.isArray(p.skipIf) ? p.skipIf : [p.skipIf].filter(Boolean);

  return {
    articleType: p.articleType === 'lookbook' ? 'lookbook' : 'review',
    title: asCopy ? `${p.title || ''} (Copy)` : p.title || '',
    brand: p.brand || '',
    category: p.category || 'Facial & Skin',
    price: Number(p.price) > 0 ? p.price : '',
    bestFor: p.bestFor || '',
    imageData: p.image || '',
    imageUrlInput: p.image && p.image.startsWith('http') ? p.image : '',
    gallery: Array.isArray(p.gallery) ? p.gallery : [],
    lookProducts: Array.isArray(p.lookProducts) ? p.lookProducts : [],
    tags: Array.isArray(p.tags) ? [...p.tags] : [],
    primaryStore: p.primaryStore || 'Amazon',
    primaryUrl: p.primaryUrl || '',
    secondaryStore: p.secondaryStore || 'Nykaa',
    secondaryUrl: p.secondaryUrl || '',
    articleHeadline: p.articleHeadline || '',
    readTime: p.readTime || '2 min read',
    introStory: p.introStory || '',
    whyTitle1: why[0]?.title || '',
    whyDetail1: why[0]?.detail || '',
    whyTitle2: why[1]?.title || '',
    whyDetail2: why[1]?.detail || '',
    whyTitle3: why[2]?.title || '',
    whyDetail3: why[2]?.detail || '',
    buyIf: (Array.isArray(p.buyIf) ? p.buyIf : []).join('\n'),
    skipIf: skipArr.join('\n'),
    howToUse: p.howToUse || '',
  };
}

function AdminStudioShell() {
  const { authRequired, authenticated, authChecking, openConfirmModal, showToast } = useAdmin();
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [form, setForm] = useState(() => readDraft() || INITIAL_FORM_STATE);

  // Autosave new-review draft so refreshing doesn't lose work
  useEffect(() => {
    if (editingProductId) return;
    try {
      if (isFormDirty(form)) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      } else {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [form, editingProductId]);

  if (authChecking) {
    return (
      <main className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <p className="text-xs font-medium text-muted">Verifying Admin session...</p>
      </main>
    );
  }

  if (authRequired && !authenticated) {
    return <AdminLogin />;
  }

  function handleClearForm() {
    setEditingProductId(null);
    setForm(INITIAL_FORM_STATE);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  }

  function applyWithDirtyCheck(actionFn) {
    if (isFormDirty(form) && !editingProductId) {
      openConfirmModal({
        title: 'Replace Unsaved Draft?',
        message: 'You have an unsaved review draft in the form. Replace it?',
        onConfirm: actionFn,
      });
    } else {
      actionFn();
    }
  }

  function handleEditProduct(p) {
    applyWithDirtyCheck(() => {
      setEditingProductId(p.id);
      setForm(productToFormState(p, false));
      setActiveTab('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Loaded "${p.title}" for editing`);
    });
  }

  function handleDuplicateProduct(p) {
    applyWithDirtyCheck(() => {
      setEditingProductId(null);
      setForm(productToFormState(p, true));
      setActiveTab('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Duplicated "${p.title}" as new draft`);
    });
  }

  function handleNewReview(presetType = 'review') {
    if (!editingProductId && presetType === 'lookbook') {
      setForm((prev) => ({
        ...prev,
        articleType: 'lookbook',
        bestFor:
          !prev.bestFor || prev.bestFor === 'Best Overall'
            ? 'Recreate Look'
            : prev.bestFor,
        lookProducts:
          Array.isArray(prev.lookProducts) && prev.lookProducts.length > 0
            ? prev.lookProducts
            : [
                {
                  id: `look-${Date.now()}`,
                  productId: '',
                  title: '',
                  brand: '',
                  role: '',
                  image: '',
                  description: '',
                  whyBest: '',
                  store: 'Nykaa',
                  buyUrl: '',
                },
              ],
      }));
    } else if (!editingProductId && presetType === 'review') {
      setForm((prev) => ({ ...prev, articleType: 'review' }));
    }
    setActiveTab('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Left Vertical Sidebar Navbar */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        editingProductId={editingProductId}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Horizontal Common Top Bar */}
        <AdminHeader
          activeTab={activeTab}
          editingProductId={editingProductId}
          onNewReview={handleNewReview}
          onResetForm={handleClearForm}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-16 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminOverview
              onOpenEditor={handleNewReview}
              onOpenCatalog={() => setActiveTab('catalog')}
              onOpenInsights={() => setActiveTab('analytics')}
              onEditProduct={handleEditProduct}
            />
          )}

          {activeTab === 'catalog' && (
            <AdminCatalogList
              editingProductId={editingProductId}
              onEditProduct={handleEditProduct}
              onDuplicateProduct={handleDuplicateProduct}
              onClearForm={handleClearForm}
              onAddNew={handleNewReview}
            />
          )}

          {activeTab === 'editor' && (
            <AdminProductForm
              editingProductId={editingProductId}
              form={form}
              setForm={setForm}
              onClearForm={handleClearForm}
            />
          )}

          {activeTab === 'analytics' && <AdminAnalyticsView />}
        </main>
      </div>

      <ConfirmModal />
      <ChangePasswordModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AdminProvider>
      <AdminStudioShell />
    </AdminProvider>
  );
}

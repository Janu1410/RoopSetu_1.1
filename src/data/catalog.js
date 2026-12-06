import catalogSnapshot from '../../shared/catalog.json';

export {
  CATEGORY_TABS,
  CATEGORY_SUBFILTERS,
  PRICE_LIMITS,
  STORAGE_KEYS,
  SVG_PLACEHOLDER,
  DEFAULT_PRODUCTS,
  STORE_OPTIONS,
  getSubFiltersFor,
} from '../../shared/catalogConstants.js';

export const INITIAL_STOREFRONT_PRODUCTS = Array.isArray(catalogSnapshot?.products)
  ? catalogSnapshot.products
  : [];

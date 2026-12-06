export const CATEGORY_TABS = [
  'All',
  'Facial & Skin',
  'Waxing',
  'Makeup Kits',
  'Lipsticks',
  'Nail Art',
  'Jewellery',
  'Outfits',
];

export const CATEGORY_SUBFILTERS = {
  All: ['All Picks', 'Under ₹600', 'Bridal', 'Festive', 'Daily Wear', 'Beginner Friendly'],
  'Facial & Skin': ['All Facial & Skin', 'Oily Skin', 'Dry Skin', 'Sensitive Skin', 'Bridal Glow', 'De-Tan'],
  Waxing: ['All Waxing', 'Sensitive Skin', 'Face & Upper Lip', 'Arms & Legs', 'Low Pain', 'Post-Wax Care'],
  'Makeup Kits': ['All Makeup Kits', 'Beginner Friendly', 'Daily Office', 'Bridal Kit', 'Oily Skin', 'Under ₹1,500'],
  Lipsticks: ['All Lipsticks', 'Wheatish Skin', 'Dusky Skin', 'Fair Skin', 'Matte Transfer-Proof', 'Under ₹600'],
  'Nail Art': ['All Nail Art', 'Press-On Nails', 'Gel & Kits', 'Bridal & Festive', 'Minimal Daily', 'Tools & Brushes'],
  Jewellery: ['All Jewellery', 'Bridal Sets', 'Kundan & Pearl', 'Minimal Daily', 'Oxidised & Ethnic', 'Under ₹1,000'],
  Outfits: ['All Outfits', 'Wedding & Festive', 'Sarees & Lehengas', 'Everyday Ethnic', 'Indo-Western', 'Under ₹2,000'],
};

export const PRICE_LIMITS = {
  'Under ₹600': 600,
  'Under ₹1,000': 1000,
  'Under ₹1,500': 1500,
  'Under ₹2,000': 2000,
};

export const STORAGE_KEYS = {
  products: 'roopsetu_v4_products',
  saved: 'roopsetu_v4_saved',
};

export const SVG_PLACEHOLDER =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#F5ECEF"/><text x="200" y="255" text-anchor="middle" fill="#5A1826" font-family="Georgia,serif" font-size="24" opacity="0.65">RoopSetu</text></svg>'
  );

// Products are added by the Admin Studio and stored in PostgreSQL — no preloaded sample images.
export const DEFAULT_PRODUCTS = [];

export const STORE_OPTIONS = ['Amazon', 'Nykaa', 'Myntra', 'Flipkart', 'Meesho'];

export function getSubFiltersFor(cat) {
  return CATEGORY_SUBFILTERS[cat] || CATEGORY_SUBFILTERS.All;
}

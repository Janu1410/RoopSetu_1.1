/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FAF7F2',
        surface: '#FFFFFF',
        hairline: '#EAE3D9',
        charcoal: '#1F1A18',
        bodyInk: '#332C28',
        muted: '#7D7169',
        wine: '#5A1826',
        wineHover: '#45111C',
        gold: '#B8924A',
        goldInk: '#9A7434',
        blush: '#F5ECEF',
        sageTint: '#F2F7F4',
        amberTint: '#FDF7ED',
      },
      fontFamily: {
        brand: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      },
    },
  },
  plugins: [],
};

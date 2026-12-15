/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: { navy: { 950: '#081B2D', 900: '#0d2740', 800: '#12324f' }, accent: { DEFAULT: '#6d4aff', soft: '#8f74ff' } },
      fontFamily: { sans: ['"Merriweather Sans"', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
      boxShadow: { glow: '0 10px 30px -10px rgba(109,74,255,.55)' },
    },
  },
  plugins: [],
}

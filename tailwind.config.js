/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        butler: {
          cream: '#F5EFE2',
          ivory: '#FCFBF7',
          pill: '#E8DEC4',
          border: '#EDE6D6',
          gold: '#B4891C',
          goldDark: '#9A7418',
          espresso: '#2C2214',
          muted: '#7A6F5D',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(44, 34, 20, 0.07), 0 1px 3px rgba(44, 34, 20, 0.04)',
      },
    },
  },
  plugins: [],
};
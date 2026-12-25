/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF0FA',
          100: '#D9DCF3',
          200: '#B4B9E8',
          300: '#8891D9',
          400: '#5A64C4',
          500: '#3B42A3',
          600: '#2B2A7B',
          700: '#232266',
          800: '#1B1B50',
          900: '#14143D',
        },
        crimson: {
          50: '#FEF2F2',
          100: '#FDE3E4',
          500: '#E5252B',
          600: '#D41E24',
          700: '#B0181D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        card: '0 4px 16px -4px rgb(15 23 42 / 0.06), 0 1px 3px 0 rgb(15 23 42 / 0.04)',
      },
    },
  },
  plugins: [],
};

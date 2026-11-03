/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#e1ecf5',
          200: '#c3d8eb',
          300: '#94bfe0',
          400: '#5da0d1',
          500: '#3582be',
          600: '#2567a1',
          700: '#1e5282',
          800: '#1b456d',
          900: '#10243A', // Non-negotiable Master Navy
          950: '#0b1726',
        },
        brand: {
          blue: '#2563EB',
          teal: '#14B8A6',
          bg: '#F7F9FC',
          darkBg: '#0B132B',
          cardDark: '#1C2541',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

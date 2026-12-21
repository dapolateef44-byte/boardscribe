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
        brand: {
          50: '#f7f5f2',
          100: '#ede8e1',
          200: '#dcd2c4',
          300: '#c5b59e',
          400: '#ad9577',
          500: '#997e5d',
          600: '#83674c',
          700: '#69513e',
          800: '#564336',
          900: '#48382f',
          950: '#281e19',
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['Merriweather', 'Georgia', 'Cambria', 'serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}

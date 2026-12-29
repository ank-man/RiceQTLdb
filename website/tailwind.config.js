/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Scoped, not global: dark: variants only apply inside an ancestor carrying the "dark" class.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // RiceQTLdb: "wheat" is the neutral scale the shared pages are written against, and
        // "green" the single accent. Both carry this site's own colours.
        wheat: {
          50: '#ffffff',
          100: '#f6f9f9',
          200: '#e3eeeb',
          300: '#c7dfd9',
          400: '#89c0b2',
          500: '#4e9f8b',
          600: '#337766',
          700: '#23574a',
          800: '#15372f',
          900: '#0c211c',
        },
        green: {
          50: '#eafaf4',
          100: '#cbf2e3',
          200: '#98e5c9',
          300: '#5ed2a9',
          400: '#2fb98a',
          500: '#179a70',
          600: '#0f7b5b',
          700: '#10614a',
          800: '#104e3d',
          900: '#06281f',
          950: '#06281f',
        },
        ink: {
          700: '#4c6360',
          800: '#374b48',
          900: '#24322f',
        },
      },
      fontFamily: {
        sans: ['"Manrope"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Young Serif"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { card: '1rem' },
    },
  },
  plugins: [],
}

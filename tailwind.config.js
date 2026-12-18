/** @type {import('tailwindcss').Config} */
// v0.2.0 | 12/18/2026 1:13 AM PST -- the indigo colors now read CSS variables (--c-50 to --c-900, defaults in index.css) so a client's main color can recolor the whole portal. Nothing else changes.
const shade = n => `rgb(var(--c-${n}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        indigo: {
          50: shade(50),
          100: shade(100),
          200: shade(200),
          300: shade(300),
          400: shade(400),
          500: shade(500),
          600: shade(600),
          700: shade(700),
          800: shade(800),
          900: shade(900),
        },
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: 'rgba(var(--color-primary-rgb), 0.05)',
          100: 'rgba(var(--color-primary-rgb), 0.1)',
          200: 'rgba(var(--color-primary-rgb), 0.2)',
          300: 'rgba(var(--color-primary-rgb), 0.4)',
          400: 'rgba(var(--color-primary-rgb), 0.6)',
          500: 'var(--color-primary)',
          600: 'var(--color-primary)',
          700: 'var(--color-primary)',
          800: 'rgba(var(--color-primary-rgb), 0.9)',
          900: 'rgba(var(--color-primary-rgb), 0.95)',
        },
        secondary: {
          500: 'var(--color-secondary)',
          600: 'var(--color-secondary)',
        },
        accent: {
          500: 'var(--color-accent)',
          600: 'var(--color-accent)',
        },
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#060b18',
          900: '#0a1128',
          800: '#111a33',
          700: '#182243',
        },
        gold: {
          400: '#f2d06b',
          500: '#d4af37',
          600: '#b8922a',
        },
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        glow: '0 0 40px rgba(212, 175, 55, 0.15)',
        cyan: '0 0 30px rgba(34, 211, 238, 0.15)',
      },
      backgroundImage: {
        'lux-gradient': 'linear-gradient(135deg, #22d3ee 0%, #a78bfa 50%, #d4af37 100%)',
      },
    },
  },
  plugins: [],
}

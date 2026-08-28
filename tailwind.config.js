/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        care: {
          green: {
            bg: '#ecfdf5',
            border: '#a7f3d0',
            text: '#065f46',
            badge: '#10b981'
          },
          yellow: {
            bg: '#fffbeb',
            border: '#fde68a',
            text: '#92400e',
            badge: '#f59e0b'
          },
          red: {
            bg: '#fef2f2',
            border: '#fecaca',
            text: '#991b1b',
            badge: '#ef4444'
          }
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'Noto Sans Telugu', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 2px 8px -2px rgba(0, 0, 0, 0.05), 0 1px 4px -1px rgba(0, 0, 0, 0.03)',
        'card-hover': '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)',
        'touch': '0 4px 14px 0 rgba(13, 148, 136, 0.25)',
        'emergency': '0 4px 20px 0 rgba(239, 68, 68, 0.35)',
      },
      keyframes: {
        pulseSlow: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.08)', opacity: '0.85' },
        },
        wave: {
          '0%': { height: '8px' },
          '50%': { height: '32px' },
          '100%': { height: '8px' },
        }
      },
      animation: {
        'pulse-slow': 'pulseSlow 2s ease-in-out infinite',
        'wave-bar': 'wave 1.2s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}


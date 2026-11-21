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
        chanakya: {
          navy: '#172B49',
          'navy-dark': '#0E1C30',
          'navy-light': '#213A60',
          blue: '#345C87',
          'blue-light': '#EBF2FA',
          gold: '#B89453',
          'gold-light': '#F5EEDB',
          'gold-hover': '#9E7E44',
          ivory: '#F7F5F0',
          surface: '#FFFFFF',
          slate: '#64748B',
          text: '#172033',
          border: '#E4E7EC',
          'soft-grey': '#F1F3F6',
          // Dark mode counterparts
          dark: {
            bg: '#101827',
            surface: '#172235',
            'surface-secondary': '#202D42',
            text: '#F4F6FA',
            'text-muted': '#A9B4C5',
            border: '#334155',
            accent: '#C6A66B'
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Inter', 'Georgia', 'serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(23, 43, 73, 0.08)',
        'glass-hover': '0 12px 40px 0 rgba(23, 43, 73, 0.14)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'card': '0 2px 8px -2px rgba(23, 43, 73, 0.06), 0 1px 4px -1px rgba(23, 43, 73, 0.04)',
        'card-hover': '0 12px 24px -4px rgba(23, 43, 73, 0.12), 0 4px 8px -2px rgba(23, 43, 73, 0.06)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.25s ease-out forwards',
        'slide-up': 'slideUp 0.3s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      }
    },
  },
  plugins: [],
}

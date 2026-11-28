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
          50: '#F0F1FE',
          100: '#E0E1FD',
          200: '#C2C4FB',
          300: '#999BF7',
          400: '#7173F2',
          DEFAULT: '#4C4DDC',
          hover: '#3F40E7',
          600: '#3F40E7',
          700: '#3031BE',
          800: '#232490',
          900: '#171862',
        },
        sidebar: {
          bg: '#0F0F1A',
          hover: '#191A2E',
          active: '#21223D',
          border: '#1E1F36',
          muted: '#8B8EA7',
          text: '#E5E7EB',
        },
        workspace: {
          bg: '#F8F9FA',
          card: '#FFFFFF',
          border: '#E5E7EB',
          subtle: '#F1F3F5',
        },
        status: {
          completed: '#10B981',
          'completed-bg': '#ECFDF5',
          review: '#EAB308',
          'review-bg': '#FEFCE8',
          inProgress: '#4C4DDC',
          'inProgress-bg': '#EEF2FF',
          pending: '#6B7280',
          'pending-bg': '#F3F4F6',
        }
      },
      fontFamily: {
        sans: ['"SF Pro Display"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'card-hover': '0 8px 16px -4px rgba(76, 77, 220, 0.12), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'drawer': '-4px 0 24px rgba(0, 0, 0, 0.15)',
      }
    },
  },
  plugins: [],
}


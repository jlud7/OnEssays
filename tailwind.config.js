/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        'serif': ['Spectral', 'Georgia', 'serif'],
        'ui': ['DM Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        // Literary warm palette
        parchment: {
          50: '#fefdfb',
          100: '#faf8f5',
          200: '#f5f2ed',
          300: '#ebe7e0',
          400: '#d4cfc5',
          500: '#b5aea3',
          600: '#8a8279',
          700: '#5c564d',
          800: '#2d2a26',
          900: '#1a1816',
        },
        ink: {
          50: '#f5f4f3',
          100: '#e8e6e1',
          200: '#d1cdc5',
          300: '#b8b5ae',
          400: '#8a8279',
          500: '#5c564d',
          600: '#4a453d',
          700: '#3a3631',
          800: '#2d2a26',
          900: '#1a1816',
        },
        amber: {
          50: '#fef8ec',
          100: '#fceecc',
          200: '#f9db8e',
          300: '#f5c650',
          400: '#e4a853',
          500: '#c47d2a',
          600: '#a6611c',
          700: '#87471a',
          800: '#6e391c',
          900: '#5c2f1b',
        },
        teal: {
          50: '#effefa',
          100: '#c7fbf1',
          200: '#90f6e5',
          300: '#4ecdc4',
          400: '#2bb8ae',
          500: '#1e5f5f',
          600: '#0f7a73',
          700: '#11625d',
          800: '#134e4b',
          900: '#14423f',
        },
      },
      animation: {
        'in': 'fadeIn 0.2s ease-out',
        'pulse': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        'literary': '0 4px 12px rgba(45, 42, 38, 0.08)',
        'literary-lg': '0 8px 24px rgba(45, 42, 38, 0.12)',
      },
    },
  },
  plugins: [],
}

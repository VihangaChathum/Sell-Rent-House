/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.25rem',
      screens: {
        '2xl': '1280px',
      },
    },
    extend: {
      colors: {
        border: '#DCE7E1',
        input: '#DCE7E1',
        ring: '#064E3B',
        background: '#F5F8F6',
        foreground: '#15241E',
        primary: {
          DEFAULT: '#064E3B',
          light: '#0B6E4F',
          dark: '#032E22',
          foreground: '#FFFFFF',
        },
        forest: {
          DEFAULT: '#032E22',
          light: '#064E3B',
          dark: '#021F17',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#E8F3EE',
          foreground: '#032E22',
        },
        mint: {
          DEFAULT: '#D7ECE2',
          soft: '#EEF6F2',
          foreground: '#032E22',
        },
        accent: {
          DEFAULT: '#064E3B',
          light: '#0B6E4F',
          dark: '#032E22',
          foreground: '#FFFFFF',
        },
        success: {
          DEFAULT: '#16A34A',
          foreground: '#FFFFFF',
        },
        destructive: {
          DEFAULT: '#DC2626',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: '#E8F3EE',
          foreground: '#52685E',
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#15241E',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#15241E',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s ease-out both',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

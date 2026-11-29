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
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#1a2744',
          light: '#2a3d66',
          dark: '#0f1a30',
          foreground: '#ffffff',
        },
        secondary: {
          DEFAULT: '#eee9e2',
          foreground: '#1a2744',
        },
        accent: {
          DEFAULT: '#c8a45c',
          light: '#dfc07d',
          dark: '#a88a3e',
          foreground: '#0f1a30',
        },
        destructive: {
          DEFAULT: '#e74c3c',
          foreground: '#ffffff',
        },
        muted: {
          DEFAULT: '#eee9e2',
          foreground: '#6b6560',
        },
        popover: {
          DEFAULT: '#ffffff',
          foreground: '#2c2926',
        },
        card: {
          DEFAULT: '#ffffff',
          foreground: '#2c2926',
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

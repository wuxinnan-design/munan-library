/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        paper: {
          50: "#FAF7F0",
          100: "#F5F1E8",
          200: "#EBE5D6",
          300: "#DDD4BC",
        },
        ink: {
          900: "#2C1F14",
          800: "#3D2C1E",
          700: "#5A4632",
          600: "#7A6550",
          500: "#9B8B7A",
        },
        amber: {
          accent: "#B8860B",
          light: "#DAA520",
          soft: "#F0E68C",
        },
        sage: {
          dark: "#2D4A3E",
          mid: "#4A6B5C",
          light: "#7A9B8C",
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Source Han Serif"', 'Georgia', 'serif'],
        sans: ['"Noto Sans SC"', '"Source Han Sans"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-bottom': 'slideInBottom 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'float': 'float 3s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'typing': 'typing 0.8s steps(20) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInBottom: {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        typing: {
          '0%': { width: '0' },
          '100%': { width: '100%' },
        },
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(61, 44, 30, 0.08)',
        'soft-lg': '0 8px 40px rgba(61, 44, 30, 0.12)',
        'paper': '0 2px 10px rgba(61, 44, 30, 0.06), inset 0 1px 0 rgba(255,255,255,0.5)',
        'glow-amber': '0 0 20px rgba(184, 134, 11, 0.3)',
      },
    },
  },
  plugins: [],
};

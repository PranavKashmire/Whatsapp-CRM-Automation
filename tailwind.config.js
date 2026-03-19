/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        neo: {
          bg: '#f4f4f0',
          black: '#1a1a1a',
          white: '#ffffff',
          yellow: '#fbbf24',
          lime: '#a3e635',
          cyan: '#22d3ee',
          pink: '#f472b6',
          red: '#f87171',
          blue: '#60a5fa',
        }
      },
      boxShadow: {
        'neo': '4px 4px 0px 0px rgba(26,26,26,1)',
        'neo-hover': '2px 2px 0px 0px rgba(26,26,26,1)',
        'neo-active': '0px 0px 0px 0px rgba(26,26,26,1)',
        'neo-sm': '2px 2px 0px 0px rgba(26,26,26,1)',
      },
      borderWidth: {
        'neo': '3px',
      },
      borderRadius: {
        'neo': '8px',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Space Grotesk', 'sans-serif'],
      },
      animation: {
        'wobble': 'wobble 0.5s ease-in-out',
        'pop': 'pop 0.2s ease-out forwards',
      },
      keyframes: {
        wobble: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-2deg)' },
          '75%': { transform: 'rotate(2deg)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.02)' },
          '100%': { transform: 'scale(1)' },
        }
      }
    },
  },
  plugins: [],
}

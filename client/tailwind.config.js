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
          50: '#f5f7ff',
          100: '#ebf0fe',
          200: '#dce3fe',
          300: '#c3ceff',
          400: '#a2b1ff',
          500: '#7a8cff',
          600: '#5463ff',
          700: '#414df0',
          800: '#343dc4',
          900: '#2d35a1',
          950: '#1b1e61',
        },
        dark: {
          50: '#f6f6f9',
          100: '#ececf3',
          200: '#d5d6e3',
          300: '#b0b3cb',
          400: '#8488ad',
          500: '#636793',
          600: '#4e5178',
          700: '#3f4161',
          800: '#373953',
          900: '#313247',
          950: '#1d1e2b',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}

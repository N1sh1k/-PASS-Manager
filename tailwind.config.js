/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
      "./src/renderer/index.html",
      "./src/renderer/src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        colors: {
          'ya-bg': '#141414',
          'ya-surface': '#181818',
          'ya-accent': '#344cd6',
        },
        fontFamily: {
          sans: ['Inter', 'sans-serif'],
        },
      },
    },
    plugins: [],
  }
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'], // Asegúrate de incluir todos los archivos relevantes
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#EF4444', // Red 500
          dark: '#B91C1C'
        },
        secondary: '#F97316', // Orange 500
        accent: '#06B6D4', // Cyan 400
        bgapp: '#FFF7ED',
        surface: '#FFFFFF',
        textPrimary: '#0F172A',
        textMuted: '#52525B'
      }
    },
  },
  plugins: [],
}
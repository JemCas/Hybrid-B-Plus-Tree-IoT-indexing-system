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
        cyber: {
          darkest: '#070b14',
          darker: '#0a0f1d',
          dark: '#0f172a',
          card: '#131e36',
          border: '#1e293b',
          muted: '#64748b',
          light: '#94a3b8',
          text: '#f1f5f9',
          accent: '#06b6d4',
          accentHover: '#0891b2',
          teal: '#14b8a6',
          cyan: '#38bdf8',
          emerald: '#10b981',
          rose: '#f43f5e',
          amber: '#f59e0b'
        }
      },
      fontFamily: {
        mono: ['Fira Code', 'JetBrains Mono', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
      },
      colors: {
        bg: {
          primary: '#0f1117',
          secondary: '#1a1d27',
          tertiary: '#22263a',
        },
        border: {
          DEFAULT: '#2e3347',
        },
        text: {
          primary: '#f1f5f9',
          muted: '#8892a4',
        },
        accent: {
          DEFAULT: '#1B75BB',
          secondary: '#A4CE3E',
        },
        status: {
          online: '#47a141',
          charging: '#3b82f6',
          faulted: '#ef4444',
          offline: '#6b7280',
        },
        warning: '#f59e0b',
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};

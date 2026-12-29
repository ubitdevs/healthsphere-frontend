/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#eefaf9',
          100: '#d2f4f0',
          200: '#a5e8e1',
          300: '#6ad6cc',
          400: '#35bdb2',
          500: '#139b95',
          600: '#0b6e6e',
          700: '#095959',
          800: '#0a4748',
          900: '#0c3a3b',
          950: '#042224',
        },
        ink: {
          50: '#f4f7f8',
          100: '#e6ecef',
          200: '#cdd9df',
          300: '#a7bcc6',
          400: '#7896a5',
          500: '#567686',
          600: '#425d6c',
          700: '#2d4452',
          800: '#162833',
          900: '#0c1a22',
          950: '#071117',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        surface: '0 1px 2px rgba(12, 26, 34, 0.04), 0 10px 28px -18px rgba(12, 26, 34, 0.14)',
        elevated: '0 2px 6px rgba(12, 26, 34, 0.05), 0 20px 44px -22px rgba(12, 26, 34, 0.22)',
        obsidian: '0 24px 60px -24px rgba(4, 17, 23, 0.55)',
      },
    },
  },
  plugins: [],
};

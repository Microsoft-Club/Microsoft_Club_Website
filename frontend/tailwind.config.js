import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: '#E74C3C',
        lime: { ...colors.lime, DEFAULT: '#BADA55' },
        blue: { ...colors.blue, DEFAULT: '#3498DB' },
        yellow: { ...colors.yellow, DEFAULT: '#F1C40F' },
        gray: { ...colors.gray, DEFAULT: '#95A5A6' },
        navy: '#1C3A47',
        ink: 'var(--ink)',
        'ink-soft': 'var(--ink-soft)',
        paper: 'var(--paper)',
        'paper-2': 'var(--paper-2)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'Barlow', 'system-ui', 'sans-serif'],
        body: ['Barlow', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        retro: '5px 5px 0 #000000',
        'retro-sm': '3px 3px 0 #000000',
      },
      borderWidth: {
        retro: '2.5px',
      },
      borderRadius: {
        retro: '8px',
      },
    },
  },
  plugins: [],
};

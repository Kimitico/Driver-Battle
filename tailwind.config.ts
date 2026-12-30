import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        f1: {
          red: '#E10600',
          'red-hover': '#C10500',
          'red-deep': '#8F0400',
          bg: '#0B0B0D',
          surface: '#15151E',
          card: '#1C1C22',
          elevated: '#23232B',
          border: '#303038',
          'border-strong': '#44444F',
          text: '#FFFFFF',
          muted: '#B4B4BE',
          subtle: '#9494A0',
          silver: '#E4E4E7',
          'red-text': '#FF5A54',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        none: '0px',
        sm: '2px',
        DEFAULT: '4px',
        md: '4px',
      },
      boxShadow: {
        'red-glow': '0 0 24px -6px rgba(225, 6, 0, 0.35)',
        'red-line': '0 1px 0 0 rgba(225, 6, 0, 0.7)',
      },
      backgroundImage: {
        'carbon-grid':
          'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
        'red-wash':
          'linear-gradient(135deg, rgba(225,6,0,0.14) 0%, rgba(225,6,0,0) 55%)',
        'red-wash-right':
          'linear-gradient(225deg, rgba(225,6,0,0.14) 0%, rgba(225,6,0,0) 55%)',
      },
      backgroundSize: {
        grid: '32px 32px',
      },
    },
  },
  plugins: [],
};

export default config;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // The Roots' logo tile (plum to umber), softened for a shop: deep plum bar, clay actions, oat tiles
        night: '#2d2330',
        plum: '#3d2945',
        plum2: '#5e4467',
        umber: '#5c3e36',
        clay: '#b4603f',
        clay2: '#9c4f31',
        oat: '#efe8df',
        tile: '#efe9e3',
        paper: '#faf8f5',
        ink: '#231c26',
        moss: '#5c684c',
        line: '#e6e0e3',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'Helvetica', 'Arial', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: { shop: '1240px' },
    },
  },
  plugins: [],
};

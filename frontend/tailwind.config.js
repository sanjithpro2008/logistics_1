/** @type {import('tailwindcss').Config} */
export default {
  // relative: paths start from this folder, whichever folder the app is started from
  content: { relative: true, files: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'] },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // Muted versions of the launch screen colours: dusk navy, plum, sunset orange and gold.
      // Chart and map colours that need raw hex values live in src/lib/theme.ts.
      colors: {
        // text, headers and dark buttons (sky top and mountain ridges)
        navy: {
          50: '#f4f2f7',
          100: '#e8e4ef',
          200: '#cfc9dc',
          300: '#a29bb8',
          400: '#746d92',
          500: '#544d74',
          600: '#3d3862',
          700: '#2c2a52',
          800: '#1f2142',
          900: '#17203a',
          950: '#10182f',
        },
        // primary actions (the sunset orange, toned down to terracotta)
        brand: {
          50: '#fcf4ee',
          100: '#f8e6da',
          200: '#efccb8',
          300: '#e2aa8b',
          400: '#d28660',
          500: '#c26c43',
          600: '#b0572f',
          700: '#934628',
          800: '#763924',
          900: '#5f3020',
        },
        // warm greys for pages, borders and secondary text
        slate: {
          50: '#faf7f6',
          100: '#f3eeee',
          200: '#e7e0e2',
          300: '#d3cacf',
          400: '#a39aa8',
          500: '#6f6880',
          600: '#565069',
          700: '#403b55',
          800: '#2a2640',
          900: '#1b1a30',
        },
        // success and "available" states
        success: {
          50: '#f1f7f3',
          100: '#dfeee4',
          200: '#c0dccb',
          300: '#96c2a8',
          400: '#6aa585',
          500: '#4b8a6b',
          600: '#3a7157',
          700: '#2f5b47',
          800: '#27493a',
        },
        // warnings (the gold at the horizon)
        amber: {
          50: '#fdf8ec',
          100: '#f9eecb',
          200: '#f0dc9f',
          300: '#e6c46b',
          400: '#d9a945',
          500: '#c68f2e',
          600: '#a87324',
          700: '#885a20',
          800: '#6f4a20',
        },
        // information
        blue: {
          50: '#eef1f8',
          100: '#dde3f1',
          200: '#bfcae4',
          400: '#7187bb',
          500: '#546da6',
          700: '#3a4d7e',
          800: '#2c3a5e',
        },
        // the plum in the sky
        purple: {
          50: '#f8eff4',
          200: '#e2c5d5',
          400: '#b0698c',
          500: '#96506f',
          600: '#7c3a5c',
          700: '#6d3351',
        },
        // errors and destructive actions
        red: {
          50: '#fcedef',
          200: '#f0c0c6',
          400: '#d4697a',
          500: '#bd4658',
          600: '#a3303f',
          700: '#862936',
          800: '#6e252f',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(31 33 66 / 0.05), 0 1px 3px 0 rgb(31 33 66 / 0.07)',
        'card-hover':
          '0 4px 12px -2px rgb(31 33 66 / 0.10), 0 2px 6px -2px rgb(124 58 92 / 0.08)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

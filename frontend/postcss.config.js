import { fileURLToPath } from 'node:url';

// Always use the Tailwind settings in this folder, even when the app is started from the parent folder.
export default {
  plugins: {
    tailwindcss: { config: fileURLToPath(new URL('./tailwind.config.js', import.meta.url)) },
    autoprefixer: {},
  },
};

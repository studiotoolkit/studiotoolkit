import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { readFileSync } from 'fs';

// Version shown in the header, read from package.json so it never drifts.
const { version } = JSON.parse(
  readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8'),
) as { version: string };

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [
    react({
      // Temporarily disable React Compiler due to compatibility issues
      // babel: {
      //   plugins: [["babel-plugin-react-compiler"]],
      // },
    }),
  ],
  resolve: {
    alias: {
      // Ensure only one copy of React is used
      react: resolve(import.meta.dirname, './node_modules/react'),
      'react-dom': resolve(import.meta.dirname, './node_modules/react-dom'),
    },
    dedupe: ['react', 'react-dom'],
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: o build funciona em qualquer subcaminho (Vercel, GitHub Pages, artifact)
export default defineConfig({
  base: './',
  plugins: [react()]
});

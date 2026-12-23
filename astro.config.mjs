// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// NOTE: before deploying, set SITE_URL (and SITE_BASE for GitHub Pages project
// sites, e.g. "/is-it-rust-yet"). See README.md → "Deployment".
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://is-it-rust-yet.example.com',
  base: process.env.SITE_BASE ?? '/',
  // Astro 7 defaults compressHTML to "jsx" whitespace handling; keep the
  // traditional HTML-aware whitespace rules so inline spacing stays stable.
  compressHTML: true,
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/404'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});

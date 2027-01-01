import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { build as esbuild, transform as esbuildTransform } from 'esbuild';
import { createRequire } from 'node:module';

function ssrPrerenderAndInlineCssPlugin() {
  let devServer = null;
  let cachedBuildHtml = null;

  return {
    name: 'technovation-ssr-prerender-inline-css',
    enforce: 'post',
    configureServer(server) {
      devServer = server;
    },
    handleHotUpdate({ file, server }) {
      const norm = file.replace(/\\/g, '/');
      if (norm.includes('/src/styles/') && norm.endsWith('.css')) {
        server.ws.send({ type: 'full-reload' });
      }
    },
    async transformIndexHtml(html) {
      let appHtml = '';
      if (devServer) {
        const { default: App } = await devServer.ssrLoadModule('/src/App.jsx');
        appHtml = renderToString(React.createElement(React.StrictMode, null, React.createElement(App)));
        const rawCss = [
          fs.readFileSync(path.resolve('src/styles/tokens.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/loader.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/intro.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/hero.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/metallicHero.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/arcRocketHero.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/about.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/departments.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/projects.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/legacy.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/team.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/teamConsole.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/footer.css'), 'utf8'),
          fs.readFileSync(path.resolve('src/styles/designSystem.css'), 'utf8'),
        ].join('\n');
        const { code: minCss } = await esbuildTransform(rawCss, { loader: 'css', minify: true });
        html = html.replace(
          /<link rel="stylesheet"[^>]*href="\/src\/styles\/index\.css"[^>]*\/?>/,
          () => `<style>${minCss}</style>`
        );
      } else {
        if (!cachedBuildHtml) {
          const result = await esbuild({
            entryPoints: ['src/App.jsx'],
            bundle: true,
            write: false,
            format: 'cjs',
            platform: 'node',
            jsx: 'automatic',
            external: ['react', 'react-dom'],
            plugins: [
              {
                name: 'ssr-stub-client-scripts',
                setup(build) {
                  build.onResolve({ filter: /^\.\/engine\/|\/engine\/rocketRenderer$|\.css$/ }, (args) => ({
                    path: args.path,
                    namespace: 'ssr-stub',
                  }));
                  build.onLoad({ filter: /.*/, namespace: 'ssr-stub' }, () => ({
                    contents: 'export const initSmoothScroll = () => null; export const initTypewriterIntro = () => null; export const initOrigamiCanvas = () => null; export const initTeamGallery = () => null;',
                    loader: 'js',
                  }));
                },
              },
            ],
          });
          const req = createRequire(import.meta.url);
          const mod = { exports: {} };
          const fn = new Function('require', 'module', 'exports', result.outputFiles[0].text);
          fn(req, mod, mod.exports);
          const App = mod.exports.default;
          cachedBuildHtml = renderToString(React.createElement(React.StrictMode, null, React.createElement(App)));
        }
        appHtml = cachedBuildHtml;
      }
      return html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
    },
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || typeof htmlAsset.source !== 'string') return;
      let html = htmlAsset.source;
      // Inline the main render-blocking CSS bundle directly into <head> for instant FCP/LCP
      const linkMatch = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
      if (linkMatch) {
        const cssKey = linkMatch[1].replace(/^\//, '');
        const cssAsset = bundle[cssKey];
        if (cssAsset && typeof cssAsset.source === 'string') {
          html = html.replace(linkMatch[0], () => `<style>${cssAsset.source}</style>`);
        }
      }
      // Inject modulepreload hints for critical hero boot chunks to collapse the dynamic import waterfall
      const preloads = [];
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'chunk') continue;
        if (
          /^(assets\/)?(App|rocketRenderer|smoothScroll|ScrollTrigger|lenis-vendor)-/.test(fileName)
        ) {
          const href = `/${fileName}`;
          if (!html.includes(`href="${href}"`)) {
            preloads.push(`<link rel="modulepreload" crossorigin href="${href}" />`);
          }
        }
      }
      if (preloads.length) {
        html = html.replace('</head>', () => `  ${preloads.join('\n  ')}\n</head>`);
      }
      htmlAsset.source = html;
    },
  };
}

export default defineConfig({
  plugins: [react(), ssrPrerenderAndInlineCssPlugin()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          // Move the inlined entry CSS to a fresh URL after its previous URL served a cached 404.
          const generation = assetInfo.name === 'index.css' ? '-cssfix1' : '';
          return `assets/[name]-[hash]${generation}[extname]`;
        },
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three-vendor';
          if (id.includes('node_modules/lenis/')) return 'lenis-vendor';
          return undefined;
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});

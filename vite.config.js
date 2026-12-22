import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { build as esbuild } from 'esbuild';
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
    async transformIndexHtml(html) {
      let appHtml = '';
      if (devServer) {
        const { default: App } = await devServer.ssrLoadModule('/src/App.jsx');
        appHtml = renderToString(React.createElement(React.StrictMode, null, React.createElement(App)));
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
                  build.onResolve({ filter: /^\.\/scripts\// }, (args) => ({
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
      // Inline the main render-blocking index-*.css directly into <head> for instant FCP/LCP
      const linkMatch = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/index-[^"]+\.css)"[^>]*>/);
      if (linkMatch) {
        const cssKey = linkMatch[1].replace(/^\//, '');
        const cssAsset = bundle[cssKey];
        if (cssAsset && typeof cssAsset.source === 'string') {
          html = html.replace(linkMatch[0], `<style>${cssAsset.source}</style>`);
          delete bundle[cssKey];
        }
      }
      htmlAsset.source = html;
    },
  };
}

export default defineConfig({
  plugins: [react(), ssrPrerenderAndInlineCssPlugin()],
});

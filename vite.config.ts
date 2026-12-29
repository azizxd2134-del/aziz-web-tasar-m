import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const configDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(configDir, 'dist');
          const srcAssets = path.resolve(configDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Copy CNAME into dist/ so custom domain is preserved on GitHub Pages
          const cnameSrc = path.resolve(configDir, 'CNAME');
          const cnameDest = path.resolve(distDir, 'CNAME');
          if (fs.existsSync(distDir) && fs.existsSync(cnameSrc)) {
            fs.copyFileSync(cnameSrc, cnameDest);
          }
          // Generate GitHub Pages SPA fallback so direct /admin requests work without 404
          const fallback404 = path.resolve(distDir, '404.html');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(
              fallback404,
              `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DEL HAFRİYAT</title>
    <script>
      (function () {
        var l = window.location;
        var target = l.pathname + l.search + l.hash;
        if (target && target.charAt(0) === '/' && target.indexOf('//') !== 0) {
          l.replace('/?__spa_path=' + encodeURIComponent(target));
        } else {
          l.replace('/');
        }
      })();
    </script>
  </head>
  <body style="background:#0A0A0A;color:#FFFFFF;font-family:sans-serif;padding:2rem;">
    Yönlendiriliyor...
  </body>
</html>
`,
              'utf8'
            );
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(configDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

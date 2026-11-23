import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import mkcert from 'vite-plugin-mkcert'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

// https://vite.dev/config/

const backupMiddleware = async (req: any, res: any, next: any) => {
  if (req.url === '/api/save-backup' && req.method === 'POST') {
    // Needed because basicSsl might be used, we handle CORS just in case
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Collect data
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const { basePath, dateStr, orderId, pdfBase64, excelBase64, sqlContent } = data;
        
        const safeBasePath = basePath.replace(/\//g, '\\');
        let finalBasePath = safeBasePath;
        let orderFolderPath = `${finalBasePath}\\DMS BACKUP\\ORDER HISTORY\\${dateStr}\\${orderId}`;
        
        // Ensure directory exists with fallback to Desktop
        try {
          fs.mkdirSync(orderFolderPath, { recursive: true });
        } catch (err) {
          finalBasePath = `${os.homedir()}\\Desktop`;
          orderFolderPath = `${finalBasePath}\\DMS BACKUP\\ORDER HISTORY\\${dateStr}\\${orderId}`;
          fs.mkdirSync(orderFolderPath, { recursive: true });
        }
        
        // Write PDF
        if (pdfBase64) {
           const pdfBuffer = Buffer.from(pdfBase64, 'base64');
           fs.writeFileSync(`${orderFolderPath}\\${orderId}.pdf`, pdfBuffer);
        }
        
        // Write Excel
        if (excelBase64) {
           const excelBuffer = Buffer.from(excelBase64, 'base64');
           fs.writeFileSync(`${orderFolderPath}\\${orderId}.xlsx`, excelBuffer);
        }
        
        // Write SQL
        if (sqlContent) {
           fs.writeFileSync(`${orderFolderPath}\\${orderId}.sql`, sqlContent, 'utf-8');
        }
        
        res.statusCode = 200;
        res.end(JSON.stringify({ success: true, path: orderFolderPath }));
      } catch(e: any) {
        console.error('Save API Error:', e);
        res.statusCode = 500;
        res.end(JSON.stringify({ success: false, error: e.message }));
      }
    });
    return;
  }
  next();
};

export default defineConfig({
  resolve: {
    conditions: ['zbar-inlined']
  },
  server: {
    port: 5177,
    strictPort: true
  },
  plugins: [
    {
      name: 'local-backup-api',
      configureServer(server) {
        server.middlewares.use(backupMiddleware);
      },
      configurePreviewServer(server) {
        server.middlewares.use(backupMiddleware);
      }
    },
    react(),
    // mkcert(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MB
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true
      },
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'favicon-16x16.png',
        'favicon-32x32.png',
        'favicon-48x48.png',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
        'logo.png',
        'logo_transparent.png',
        'dms-logo.png',
        'logo_loader.webp',
        'logo_loader.webm',
        'logo_reveal_transparent_horizontal.webm',
        'logo_reveal_transparent_vertical.webm'
      ],
      manifest: {
        name: 'Distributor Management System',
        short_name: 'DMS',
        description: 'Distributor Management System - Enterprise Distribution & POS Portal',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/?mode=booker',
        id: '/?mode=booker&v=0.5.90',
        icons: [
          {
            src: 'pwa-192x192.png?v=0.5.90',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'pwa-512x512.png?v=0.5.90',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'pwa-maskable-512x512.png?v=0.5.90',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ],
  base: '/',
  build: {
    sourcemap: false, // Prevents generating original source code maps
    rollupOptions: {
      input: {
        main: 'index.html',
        admin: 'admin.html'
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas') || id.includes('node_modules/jspdf-autotable') || id.includes('node_modules/html-to-image')) {
            return 'export-pdf';
          }
          if (id.includes('node_modules/exceljs')) {
            return 'export-excel';
          }
          if (id.includes('node_modules/leaflet') || id.includes('node_modules/react-leaflet')) {
            return 'map-vendor';
          }
          if (id.includes('node_modules/@zxing') || id.includes('node_modules/html5-qrcode') || id.includes('node_modules/@undecaf') || id.includes('node_modules/@ericblade') || id.includes('node_modules/barcode-detector')) {
            return 'scanner-vendor';
          }
        }
      }
    },
    minify: 'terser',
    chunkSizeWarningLimit: 3000,
    terserOptions: {
      compress: {
        drop_console: true, // Completely strips all console.logs
        drop_debugger: true,
      },
      format: {
        comments: false, // Removes all comments
      }
    }
  }
})

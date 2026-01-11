import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    // تحسين حجم الـ Bundle
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // تقسيم الكود لتحسين التحميل
        manualChunks: (id) => {
          // مكتبات React الأساسية
          if (id.includes('node_modules/react/') || 
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }
          // Redux
          if (id.includes('@reduxjs/toolkit') || id.includes('react-redux')) {
            return 'vendor-redux';
          }
          // مكتبات الرسوم البيانية
          if (id.includes('recharts') || id.includes('chart.js') || id.includes('react-chartjs')) {
            return 'vendor-charts';
          }
          // مكتبات التصدير
          if (id.includes('jspdf') || id.includes('xlsx') || id.includes('file-saver') || id.includes('docx')) {
            return 'vendor-export';
          }
          // مكتبات UI
          if (id.includes('framer-motion')) {
            return 'vendor-motion';
          }
          if (id.includes('react-icons')) {
            return 'vendor-icons';
          }
          if (id.includes('react-toastify')) {
            return 'vendor-toast';
          }
          // مكتبات أخرى
          if (id.includes('axios') || id.includes('date-fns')) {
            return 'vendor-utils';
          }
        },
        // تسمية الملفات بشكل أفضل
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/png|jpe?g|svg|gif|tiff|bmp|ico|webp/i.test(ext)) {
            return 'assets/images/[name]-[hash][extname]';
          }
          if (/woff|woff2|eot|ttf|otf/i.test(ext)) {
            return 'assets/fonts/[name]-[hash][extname]';
          }
          if (ext === 'css') {
            return 'assets/css/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
      // تحسين Tree Shaking
      treeshake: {
        moduleSideEffects: false,
        propertyReadSideEffects: false,
      },
    },
    // تحسينات إضافية
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
        passes: 2,
      },
      mangle: {
        safari10: true,
      },
      format: {
        comments: false,
      },
    },
    // تفعيل Source Maps للتصحيح
    sourcemap: false,
    // تحسين CSS
    cssCodeSplit: true,
    cssMinify: true,
    // تحسين الأصول
    assetsInlineLimit: 4096,
    // تقليل حجم الـ Bundle
    reportCompressedSize: true,
  },
  // تحسين التطوير
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@reduxjs/toolkit',
      'react-redux',
      'axios',
    ],
    exclude: ['@vite/client', '@vite/env'],
  },
  // تحسين الأداء
  esbuild: {
    logOverride: { 'this-is-undefined-in-esm': 'silent' },
    // إزالة console في الإنتاج
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
  },
  // PWA
  publicDir: 'public',
  // تحسين الـ Preview
  preview: {
    port: 4173,
    strictPort: true,
  },
});

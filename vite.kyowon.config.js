import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({
  root:'app',base:'/Board/',publicDir:'public/kyowon',
  build:{outDir:'../dist-kyowon',emptyOutDir:true,sourcemap:false,
    rollupOptions:{input:resolve(process.cwd(),'app/kyowon.html'),
      output:{entryFileNames:'assets/kyowon-[name]-[hash].js',
        chunkFileNames:'assets/kyowon-[name]-[hash].js',
        assetFileNames:'assets/kyowon-[name]-[hash][extname]'}}}
});

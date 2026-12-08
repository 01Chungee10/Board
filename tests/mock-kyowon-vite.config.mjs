import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({
  root:'app',base:'/Board/',publicDir:'public/kyowon',
  resolve:{alias:[{find:'./api.js',replacement:fileURLToPath(new URL('./support/mock-kyowon-api.js',import.meta.url))}]},
  server:{host:'127.0.0.1'}
});

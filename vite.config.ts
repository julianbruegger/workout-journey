import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {brotliCompressSync, constants, gzipSync} from 'node:zlib'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    name:'compress-railway-assets',
    apply:'build',
    // Use the final bytes, including Vite's rewritten import URLs.
    writeBundle({dir},bundle){
      if(!dir)return
      for(const file of Object.keys(bundle)){
        if(!/^assets\/.*\.(js|css|bin|svg)$/.test(file))continue
        const path=join(dir,file)
        const bytes=readFileSync(path)
        const br=brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:8}})
        const gz=gzipSync(bytes,{level:9})
        if(br.length<bytes.length)writeFileSync(path+'.br',br)
        if(gz.length<bytes.length)writeFileSync(path+'.gz',gz)
      }
    },
  }],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:3000',
      '/callback': 'http://127.0.0.1:3000',
      '/privacy': 'http://127.0.0.1:3000',
      '^/assets/(barlow-condensed|dm-sans)-.*[.]woff2$': 'http://127.0.0.1:3000',
    },
  },
})

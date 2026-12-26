import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
 base:process.env.VITE_BASE_PATH||'/',
 plugins:[react(),tailwindcss(),VitePWA({registerType:'prompt',includeAssets:['icon.svg','icon-192.png','icon-512.png'],manifest:{name:'Keeps',short_name:'Keeps',description:'A quiet home for the things you save.',start_url:'./',scope:'./',theme_color:'#fafafa',background_color:'#fafafa',display:'standalone',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]}})]
});

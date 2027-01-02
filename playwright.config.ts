import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir:'e2e',timeout:30000,workers:1,
 use:{headless:true,launchOptions:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']}:{},baseURL:'http://localhost:4173'},
 webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://localhost:4173',reuseExistingServer:false,timeout:30000}
});

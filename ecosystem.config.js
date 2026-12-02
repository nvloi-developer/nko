// PM2: build both apps first (backend: npm run build, frontend: npm run build — with the backend running).
// Start: pm2 start ecosystem.config.js · Logs: pm2 logs · Stop: pm2 delete all
module.exports = {
  apps: [
    { name: 'nko-api', cwd: './backend', script: 'dist/main.js', env: { NODE_ENV: 'production' }, max_memory_restart: '512M' },
    { name: 'nko-web', cwd: './frontend', script: 'node_modules/next/dist/bin/next', args: 'start -p 3000', env: { NODE_ENV: 'production' }, max_memory_restart: '768M' },
  ],
};

// pm2 keeps the app running and restarts it on crash or reboot.
// Start on EC2 with:  pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'file-upload-api',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};

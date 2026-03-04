// DWELLZER — PM2 Ecosystem Config
// Used for VPS (Ubuntu) deployment with PM2 process manager.
// Railway and Vercel deployments do NOT use this file.
//
// Usage:
//   pm2 start ecosystem.config.js
//   pm2 save
//   pm2 startup

module.exports = {
  apps: [
    {
      name:   "dwellzer-web",
      script: "node_modules/.bin/next",
      args:   "start",
      cwd:    "/var/www/dwellzer",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT:     3000,
      },
      error_file: "/var/log/dwellzer/web-error.log",
      out_file:   "/var/log/dwellzer/web-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      max_restarts: 10,
      restart_delay: 5000,
    },
    {
      name:   "dwellzer-socket",
      script: "server.js",
      cwd:    "/var/www/dwellzer",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT:     3001,
      },
      error_file: "/var/log/dwellzer/socket-error.log",
      out_file:   "/var/log/dwellzer/socket-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      max_restarts: 10,
      restart_delay: 5000,
    },
  ],
};

module.exports = {
  apps: [
    {
      name: "gogetit",
      cwd: "/var/www/gogetit.tyo.ai",
      script: "node_modules/next/dist/bin/next",
      // Localhost only: all traffic comes through nginx
      args: "start -H 127.0.0.1 -p 3070",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "450M",
      kill_timeout: 5000,
      env: { NODE_ENV: "production", PORT: 3070 },
    },
    {
      name: "gogetit-worker",
      cwd: "/var/www/gogetit.tyo.ai",
      script: "node_modules/tsx/dist/cli.mjs",
      args: "--env-file=.env src/worker/index.ts",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "250M",
      kill_timeout: 10000,
      env: { NODE_ENV: "production" },
    },
  ],
};

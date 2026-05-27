module.exports = {
  apps: [
    {
      name: "uruk-ledger-api",
      script: "dist-server/index.js",
      cwd: "/var/www/uruk-ledger",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
      },
      env_file: "/var/www/uruk-ledger/.env",
      max_memory_restart: "512M",
    },
  ],
};

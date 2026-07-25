module.exports = {
  apps: [
    {
      name: 'autocastro-api',
      script: 'dist/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3005,
      },
    },
  ],
};

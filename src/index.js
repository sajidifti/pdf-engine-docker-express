require('dotenv').config();

const app = require('./app');
const { initCluster, shutdownCluster } = require('./services/browser-cluster');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    // Initialize the Puppeteer cluster before accepting requests
    await initCluster();
    console.log('✅ Browser cluster initialized');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 PDF Engine running on port ${PORT}`);
      console.log(`📄 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔒 API Key auth: ${process.env.API_KEYS ? 'enabled' : 'DISABLED (no keys set)'}`);
      console.log(`⚡ Max concurrency: ${process.env.MAX_CONCURRENCY || 5}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  await shutdownCluster();
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();

const { Cluster } = require('puppeteer-cluster');

let cluster = null;

/**
 * Initialize the Puppeteer cluster for handling concurrent PDF generation.
 * Uses a pool of browser pages for maximum throughput.
 */
async function initCluster() {
  cluster = await Cluster.launch({
    concurrency: Cluster.CONCURRENCY_CONTEXT,
    maxConcurrency: parseInt(process.env.MAX_CONCURRENCY) || 5,
    monitor: process.env.MONITOR === 'true',
    timeout: 120000, // 2 minute timeout per task
    retryLimit: 1,
    puppeteerOptions: {
      headless: 'new',
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-default-apps',
        '--disable-sync',
        '--disable-translate',
        '--metrics-recording-only',
        '--mute-audio',
        '--safebrowsing-disable-auto-update',
        '--font-render-hinting=none',
      ],
    },
  });

  // Handle cluster errors
  cluster.on('taskerror', (err, data) => {
    console.error(`❌ Cluster task error: ${err.message}`);
  });
}

/**
 * Generate a PDF from a URL.
 *
 * @param {Object} options
 * @param {string} options.url - The URL to render
 * @param {number} options.delay - Delay in ms after page load
 * @param {string} options.format - Page format (A4, Letter, etc.)
 * @param {boolean} options.landscape - Landscape orientation
 * @param {Object} options.margin - Margins {top, right, bottom, left}
 * @returns {Promise<Buffer>} PDF buffer
 */
async function generatePdfFromUrl(options) {
  if (!cluster) throw new Error('Browser cluster not initialized');

  const pdfBuffer = await cluster.execute(options, async ({ page, data }) => {
    const { url, delay, format, landscape, margin, waitUntil } = data;

    // Set a reasonable viewport
    await page.setViewport({ width: 1920, height: 1080 });

    // Navigate to the URL
    await page.goto(url, {
      waitUntil: waitUntil || 'networkidle0',
      timeout: 60000,
    });

    // Optional delay to let JS execute
    if (delay && delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }

    // Generate PDF
    const pdf = await page.pdf({
      format: format || 'A4',
      landscape: landscape || false,
      margin: margin || { top: '0', right: '0', bottom: '0', left: '0' },
      printBackground: true,
      preferCSSPageSize: false,
    });

    return Buffer.from(pdf);
  });

  return pdfBuffer;
}

/**
 * Generate a PDF from raw HTML content.
 *
 * @param {Object} options
 * @param {string} options.html - The HTML content to render
 * @param {number} options.delay - Delay in ms after content load
 * @param {string} options.format - Page format
 * @param {boolean} options.landscape - Landscape orientation
 * @param {Object} options.margin - Margins
 * @returns {Promise<Buffer>} PDF buffer
 */
async function generatePdfFromHtml(options) {
  if (!cluster) throw new Error('Browser cluster not initialized');

  const pdfBuffer = await cluster.execute(options, async ({ page, data }) => {
    const { html, delay, format, landscape, margin } = data;

    // Set a reasonable viewport
    await page.setViewport({ width: 1920, height: 1080 });

    // Set HTML content
    await page.setContent(html, {
      waitUntil: 'networkidle0',
      timeout: 60000,
    });

    // Optional delay
    if (delay && delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }

    // Generate PDF
    const pdf = await page.pdf({
      format: format || 'A4',
      landscape: landscape || false,
      margin: margin || { top: '0', right: '0', bottom: '0', left: '0' },
      printBackground: true,
      preferCSSPageSize: false,
    });

    return Buffer.from(pdf);
  });

  return pdfBuffer;
}

/**
 * Gracefully shut down the cluster.
 */
async function shutdownCluster() {
  if (cluster) {
    await cluster.idle();
    await cluster.close();
    cluster = null;
    console.log('🛑 Browser cluster shut down');
  }
}

module.exports = {
  initCluster,
  generatePdfFromUrl,
  generatePdfFromHtml,
  shutdownCluster,
};

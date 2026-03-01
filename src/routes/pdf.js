const express = require('express');
const router = express.Router();
const { generatePdfFromUrl, generatePdfFromHtml } = require('../services/browser-cluster');

// Valid page formats for Puppeteer
const VALID_FORMATS = [
  'Letter', 'Legal', 'Tabloid', 'Ledger',
  'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6',
];

// Valid orientations
const VALID_ORIENTATIONS = ['portrait', 'landscape'];

/**
 * Parse margin value(s) into Puppeteer margin object.
 */
function parseMargins(margin) {
  if (margin === undefined || margin === null) {
    return { top: '0', right: '0', bottom: '0', left: '0' };
  }

  if (typeof margin === 'object' && !Array.isArray(margin)) {
    return {
      top: String(margin.top || '0'),
      right: String(margin.right || '0'),
      bottom: String(margin.bottom || '0'),
      left: String(margin.left || '0'),
    };
  }

  const val = String(margin);
  return { top: val, right: val, bottom: val, left: val };
}

/**
 * Generate a default filename: PDF_<timestamp>
 */
function defaultFilename() {
  const now = new Date();
  const ts = now.toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
  return `PDF_${ts}`;
}

/**
 * Build a sanitized PDF options object from request params.
 */
function buildPdfOptions(params) {
  const {
    url,
    html,
    filename,
    delay,
    format,
    page_size,
    orientation,
    margin,
    margins,
    wait_until,
  } = params;

  const pageFormat = (format || page_size || process.env.DEFAULT_PAGE_FORMAT || 'A4').trim();
  if (!VALID_FORMATS.includes(pageFormat)) {
    throw new Error(`Invalid page format "${pageFormat}". Valid formats: ${VALID_FORMATS.join(', ')}`);
  }

  const orient = (orientation || process.env.DEFAULT_ORIENTATION || 'portrait').toLowerCase().trim();
  if (!VALID_ORIENTATIONS.includes(orient)) {
    throw new Error(`Invalid orientation "${orient}". Use "portrait" or "landscape".`);
  }

  const delayMs = parseInt(delay) || parseInt(process.env.DEFAULT_DELAY) || 0;
  if (delayMs < 0 || delayMs > 30000) {
    throw new Error('Delay must be between 0 and 30000 milliseconds.');
  }

  let pdfFilename = filename ? String(filename).trim() : defaultFilename();
  if (!pdfFilename.toLowerCase().endsWith('.pdf')) {
    pdfFilename += '.pdf';
  }

  return {
    url: url ? String(url).trim() : null,
    html: html || null,
    filename: pdfFilename,
    delay: delayMs,
    format: pageFormat,
    landscape: orient === 'landscape',
    margin: parseMargins(margin || margins),
    waitUntil: wait_until || 'networkidle0',
  };
}

// ─────────────────────────────────────────────────────────────────────
// GET /api/pdf/generate
// ─────────────────────────────────────────────────────────────────────
router.get('/generate', async (req, res) => {
  try {
    const { url } = req.query;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query parameter: url',
      });
    }

    const options = buildPdfOptions(req.query);

    console.log(`📄 GET PDF from URL: ${options.url} | Format: ${options.format} | Delay: ${options.delay}ms`);

    const pdfBuffer = await generatePdfFromUrl(options);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${options.filename}"`,
      'Content-Length': pdfBuffer.length,
    });

    return res.send(pdfBuffer);
  } catch (err) {
    console.error('GET /generate error:', err.message);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate PDF',
    });
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/pdf/generate
// ─────────────────────────────────────────────────────────────────────
router.post('/generate', async (req, res) => {
  try {
    const { url, html } = req.body;

    if (!url && !html) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: provide either "url" or "html" in the request body.',
      });
    }

    if (url && html) {
      return res.status(400).json({
        success: false,
        error: 'Provide either "url" or "html", not both.',
      });
    }

    const options = buildPdfOptions(req.body);

    if (url) {
      console.log(`📄 POST PDF from URL: ${options.url} | Format: ${options.format} | Delay: ${options.delay}ms`);
      const pdfBuffer = await generatePdfFromUrl(options);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${options.filename}"`,
        'Content-Length': pdfBuffer.length,
      });

      return res.send(pdfBuffer);
    }

    if (html) {
      console.log(`📄 POST PDF from HTML | Format: ${options.format} | Delay: ${options.delay}ms`);
      const pdfBuffer = await generatePdfFromHtml(options);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${options.filename}"`,
        'Content-Length': pdfBuffer.length,
      });

      return res.send(pdfBuffer);
    }
  } catch (err) {
    console.error('POST /generate error:', err.message);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate PDF',
    });
  }
});

module.exports = router;

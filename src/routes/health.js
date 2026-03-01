const express = require('express');
const router = express.Router();

// ─────────────────────────────────────────────────────────────────────
// GET /api/health
// Health check endpoint (no auth required)
// ─────────────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;

/**
 * API Key Authentication Middleware
 *
 * Validates the API key from the `x-api-key` header or `api_key` query parameter
 * against the comma-separated list in the API_KEYS environment variable.
 */
function authenticate(req, res, next) {
  const apiKeys = process.env.API_KEYS;

  // If no API keys are configured, skip authentication (development convenience)
  if (!apiKeys || apiKeys.trim() === '') {
    console.warn('⚠️  No API_KEYS set — authentication is disabled!');
    return next();
  }

  const validKeys = apiKeys.split(',').map((k) => k.trim()).filter(Boolean);

  // Check header first, then query param
  const providedKey = req.headers['x-api-key'] || req.query.api_key;

  if (!providedKey) {
    return res.status(401).json({
      success: false,
      error: 'Missing API key. Provide it via x-api-key header or api_key query parameter.',
    });
  }

  if (!validKeys.includes(providedKey)) {
    return res.status(403).json({
      success: false,
      error: 'Invalid API key.',
    });
  }

  next();
}

module.exports = { authenticate };

'use strict';

const { GEMINI_MODEL } = require('./_lib/gemini');

module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    hasGemini: Boolean(process.env.GEMINI_API_KEY),
    hasSerpApi: Boolean(process.env.SERPAPI_KEY),
    model: GEMINI_MODEL,
  });
};

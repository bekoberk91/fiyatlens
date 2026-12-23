'use strict';

const { handlePriceRequest } = require('./_lib/gemini');

module.exports = async function handler(req, res) {
  return handlePriceRequest(req, res, { allowImage: false });
};

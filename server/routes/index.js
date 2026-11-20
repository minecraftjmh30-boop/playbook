const express = require('express');

const router = express.Router();

/**
 * Health check endpoint. Returns a simple JSON response to verify the server is running.
 * @returns {object} Status object.
 */
router.get('/health', (req, res) => {
    res.json({ ok: true });
});

module.exports = router;

const express = require('express');

const router = express.Router();

/**
 * Health check endpoint. Returns a simple JSON response to verify the server is running.
 * @returns {object} Status object.
 */
router.get('/health', (req, res) => {
    res.json({ ok: true });
});

// Mount public auth routes (signup, login, logout, /me) before requireAuth
const authRouter = require('./auth');
router.use('/auth', authRouter);

// All routes mounted after this point require authentication
const requireAuth = require('../middleware/requireAuth');
router.use(requireAuth);

// Huddle CRUD and join-by-code routes (authenticated)
const huddlesRouter = require('./huddles');
router.use('/huddles', huddlesRouter);

module.exports = router;

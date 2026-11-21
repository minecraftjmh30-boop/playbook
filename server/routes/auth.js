/**
 * Authentication routes — signup, login, logout, and session restore.
 *
 * Implements §2.5 F3: signup, login, logout, session restore, and the two gate middlewares.
 * Only signup and login are public; /me requires authentication.
 */

const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { setSessionCookie, clearSessionCookie } = require('../session');
const { HttpError, badRequest, unauthorized, forbidden, conflict } = require('../httpError');
const { selfUser } = require('../serializers');
const { asString } = require('../validate');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// ---------------------------------------------------------------------------
// Login rate limiter — in-memory, ~15 lines, no package
// Tracks failures per "email:ip" key; 10 failures per 15 minutes → 429
// ---------------------------------------------------------------------------

const loginAttempts = new Map();

/**
 * Clean up expired entries from the login attempt tracker.
 */
function cleanupLoginAttempts() {
    const now = Date.now();
    for (const [key, value] of loginAttempts.entries()) {
        if (now - value.start > 15 * 60 * 1000) {
            loginAttempts.delete(key);
        }
    }
}

/**
 * Check and record a login attempt. Returns true if the attempt is allowed.
 * @param {string} email - The email being logged in.
 * @param {string} ip - The client IP address.
 * @returns {boolean} True if the login attempt is allowed, false if rate limited.
 */
function checkLoginRateLimit(email, ip) {
    cleanupLoginAttempts();
    const key = `${email}:${ip}`;
    const record = loginAttempts.get(key);
    if (record && record.count >= 10) {
        return false;
    }
    return true;
}

/**
 * Record a failed login attempt.
 * @param {string} email - The email that failed.
 * @param {string} ip - The client IP address.
 */
function recordLoginFailure(email, ip) {
    const key = `${email}:${ip}`;
    const record = loginAttempts.get(key);
    if (!record) {
        loginAttempts.set(key, { count: 1, start: Date.now() });
    } else if (Date.now() - record.start > 15 * 60 * 1000) {
        loginAttempts.set(key, { count: 1, start: Date.now() });
    } else {
        record.count++;
    }
}

// A fixed dummy hash for timing protection when email is not found
const DUMMY_HASH = '$2a$12$XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';

/**
 * Generate a valid bcrypt dummy hash on first use.
 * @returns {Promise<string>} A bcrypt hash to use for dummy comparisons.
 */
let dummyHashPromise = null;
async function getDummyHash() {
    if (!dummyHashPromise) {
        dummyHashPromise = bcrypt.hash('dummy', 12);
    }
    return dummyHashPromise;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * POST /api/auth/signup — Create a new user account.
 * Validates types and lengths, checks email uniqueness, hashes password, sets session cookie.
 * Returns 201 with the created user.
 */
router.post('/signup', async (req, res) => {
    const { username, email, password } = req.body;

    // Validate types
    const cleanUsername = asString(username, { max: 24 });
    const cleanEmail = asString(email, { max: 254 });
    const cleanPassword = asString(password);

    if (!cleanUsername || cleanUsername.length < 3) {
        throw badRequest('Validation failed', { username: 'Username must be 3–24 characters' });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw badRequest('Validation failed', { email: 'Invalid email format' });
    }
    if (!cleanPassword || cleanPassword.length < 8 || cleanPassword.length > 72) {
        throw badRequest('Validation failed', { password: 'Password must be 8–72 characters' });
    }

    // Check email uniqueness
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
        throw conflict('Email already in use', { email: 'This email is already registered' });
    }

    // Hash password and create user — role is always 'user'
    const passwordHash = await bcrypt.hash(cleanPassword, 12);
    const friendCode = await User.generateFriendCode();

    const user = await User.create({
        username: cleanUsername,
        email: cleanEmail,
        passwordHash,
        role: 'user',
        friendCode
    });

    setSessionCookie(res, user._id);
    res.status(201).json({ user: selfUser(user) });
});

/**
 * POST /api/auth/login — Authenticate an existing user.
 * Returns 200 with the user and sets the session cookie.
 * Uses timing protection: unknown email still runs bcrypt.compare against a dummy hash.
 */
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = asString(email);
    const cleanPassword = asString(password);

    if (!cleanEmail || !cleanPassword) {
        throw badRequest('Email and password are required');
    }

    // Rate limit check
    const ip = req.ip;
    if (!checkLoginRateLimit(cleanEmail, ip)) {
        res.status(429).json({ error: { message: 'Too many login attempts. Please try again later.' } });
        return;
    }

    // Find user — include passwordHash for comparison
    const user = await User.findOne({ email: cleanEmail }).select('+passwordHash');

    if (!user) {
        // Run bcrypt.compare against a dummy hash for timing protection
        const dummy = await getDummyHash();
        await bcrypt.compare(cleanPassword, dummy);
        recordLoginFailure(cleanEmail, ip);
        throw unauthorized('Incorrect email or password');
    }

    // Check if account is disabled
    if (user.disabled) {
        recordLoginFailure(cleanEmail, ip);
        throw forbidden('Account disabled');
    }

    // Compare password
    const valid = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!valid) {
        recordLoginFailure(cleanEmail, ip);
        throw unauthorized('Incorrect email or password');
    }

    setSessionCookie(res, user._id);
    res.json({ user: selfUser(user) });
});

/**
 * POST /api/auth/logout — Clear the session cookie.
 * Works without a session. Returns 204.
 */
router.post('/logout', (req, res) => {
    clearSessionCookie(res);
    res.status(204).send();
});

/**
 * GET /api/auth/me — Return the current authenticated user.
 * Behind requireAuth. Returns 200 with the user including friends.
 */
router.get('/me', requireAuth, async (req, res) => {
    const user = await User.findById(req.user._id).populate('friends');
    if (!user) {
        throw unauthorized('Not authenticated');
    }
    res.json({ user: selfUser(user, user.friends) });
});

module.exports = router;

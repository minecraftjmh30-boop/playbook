/**
 * Session cookie helpers.
 * Creates and clears the `pb_session` cookie per §1.2.
 */

const jwt = require('jsonwebtoken');

/**
 * Sign a JWT token for the given user ID.
 * @param {string} userId - The MongoDB ObjectId of the user.
 * @returns {string} The signed JWT string.
 */
function signToken(userId) {
    return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: '7d'
    });
}

/**
 * Set the session cookie on the response.
 * @param {import('express').Response} res - The Express response object.
 * @param {string} userId - The MongoDB ObjectId of the authenticated user.
 */
function setSessionCookie(res, userId) {
    const token = signToken(userId);
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('pb_session', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days in milliseconds
    });
}

/**
 * Clear the session cookie on the response.
 * Uses the same options as setSessionCookie so the browser actually removes it.
 * @param {import('express').Response} res - The Express response object.
 */
function clearSessionCookie(res) {
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie('pb_session', {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/'
    });
}

module.exports = { setSessionCookie, clearSessionCookie };

/**
 * Authentication middleware — verifies the session cookie and loads the user.
 *
 * Reads `pb_session`, verifies the JWT, and loads the user from the database
 * on every request. A deleted or disabled account loses access immediately,
 * even if the token has not yet expired.
 *
 * Sets `req.user` on success. Returns 401 on any failure.
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { HttpError } = require('../httpError');

/**
 * Express middleware that requires a valid session.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function requireAuth(req, res, next) {
    const token = req.cookies && req.cookies.pb_session;
    if (!token) {
        throw new HttpError('Not authenticated', 401);
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
    } catch {
        throw new HttpError('Not authenticated', 401);
    }

    const userId = payload && payload.sub;
    if (!userId) {
        throw new HttpError('Not authenticated', 401);
    }

    const user = await User.findById(userId);
    if (!user) {
        // User was deleted — token is no longer valid.
        throw new HttpError('Not authenticated', 401);
    }
    if (user.disabled) {
        throw new HttpError('Account disabled', 401);
    }

    req.user = user;
    next();
}

module.exports = requireAuth;

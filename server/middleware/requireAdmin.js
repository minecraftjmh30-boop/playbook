/**
 * Admin authorization middleware — checks that the authenticated user is an admin.
 *
 * Always used after requireAuth. Returns 403 if the user is not an admin.
 */

const { HttpError } = require('../httpError');

/**
 * Express middleware that requires admin role.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        throw new HttpError('Not authorized', 403);
    }
    next();
}

module.exports = requireAdmin;

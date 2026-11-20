const { HttpError } = require('../httpError');

/**
 * Express error handler middleware.
 * Catches all errors and returns a consistent JSON response following the §1.3 error format.
 *
 * @param {Error} err - The error object.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function errorHandler(err, req, res, next) {
    // HttpError carries the status and optional fields set by the route handler
    if (err instanceof HttpError) {
        const body = { error: { message: err.message } };
        if (err.fields) {
            body.error.fields = err.fields;
        }
        return res.status(err.status).json(body);
    }

    // Mongoose validation error — 400 with per-field details
    if (err.name === 'ValidationError') {
        const fields = {};
        for (const key of Object.keys(err.errors)) {
            fields[key] = err.errors[key].message;
        }
        return res.status(400).json({
            error: { message: 'Validation failed', fields }
        });
    }

    // Mongoose CastError — malformed ObjectId, return 400
    if (err.name === 'CastError') {
        return res.status(400).json({
            error: { message: 'Invalid identifier format' }
        });
    }

    // MongoDB duplicate key — 409 Conflict
    if (err.code === 11000) {
        return res.status(409).json({
            error: { message: 'A record with this value already exists' }
        });
    }

    // Unexpected error — log it server-side, return generic 500
    console.error('Unhandled error:', err);
    return res.status(500).json({
        error: { message: 'An unexpected error occurred' }
    });
}

module.exports = errorHandler;

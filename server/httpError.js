/**
 * Custom error that carries an HTTP status code and optional validation field details.
 * Used by route handlers to signal API errors that the error handler middleware formats as JSON.
 */
class HttpError extends Error {
    /**
     * @param {string} message - Human-readable error message.
     * @param {number} status - HTTP status code.
     * @param {object} [fields] - Optional per-field error details for validation failures.
     */
    constructor(message, status, fields) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.fields = fields;
    }
}

/** @returns {HttpError} 400 Bad Request */
function badRequest(message, fields) {
    return new HttpError(message, 400, fields);
}

/** @returns {HttpError} 401 Unauthorized */
function unauthorized(message) {
    return new HttpError(message, 401);
}

/** @returns {HttpError} 403 Forbidden */
function forbidden(message) {
    return new HttpError(message, 403);
}

/** @returns {HttpError} 404 Not Found */
function notFound(message) {
    return new HttpError(message, 404);
}

/** @returns {HttpError} 409 Conflict */
function conflict(message, fields) {
    return new HttpError(message, 409, fields);
}

module.exports = { HttpError, badRequest, unauthorized, forbidden, notFound, conflict };

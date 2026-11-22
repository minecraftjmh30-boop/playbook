/**
 * Error class for API failures.
 *
 * Carries the HTTP status and optional field-level errors so the caller
 * can distinguish validation failures from network problems.
 */

export class ApiError extends Error {
    /**
     * @param {string} message - Human-readable error message.
     * @param {number} [status] - HTTP status code.
     * @param {object} [fields] - Field-level validation errors from the server.
     */
    constructor(message, status, fields) {
        super(message);
        this.name = 'ApiError';
        this.status = status || 0;
        this.fields = fields || {};
    }

    /**
     * @returns {boolean} True if the error indicates an unauthenticated request (401).
     */
    get isUnauthorized() {
        return this.status === 401;
    }

    /**
     * @returns {boolean} True if the error was caused by a network failure (status 0).
     */
    get isNetwork() {
        return this.status === 0;
    }
}

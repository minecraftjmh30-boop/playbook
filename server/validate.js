/**
 * Coerce a value to a trimmed string and optionally enforce a max length.
 * Returns null if the value is not a string.
 * @param {*} value - The value to check.
 * @param {object} [opts] - Options.
 * @param {number} [opts.max] - Maximum allowed length after trimming.
 * @returns {string|null} The trimmed string, or null if invalid.
 */
function asString(value, opts) {
    opts = opts || {};
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (opts.max !== undefined && trimmed.length > opts.max) return null;
    return trimmed;
}

/**
 * Trim a string and strip HTML tags, optionally enforcing a max length.
 * Returns null if the value is not a string.
 * @param {*} value - The value to check.
 * @param {object} [opts] - Options.
 * @param {number} [opts.max] - Maximum allowed length after cleaning.
 * @returns {string|null} The cleaned string, or null if invalid.
 */
function cleanText(value, opts) {
    opts = opts || {};
    if (typeof value !== 'string') return null;
    let cleaned = value.trim().replace(/<[^>]*>/g, '');
    if (opts.max !== undefined && cleaned.length > opts.max) return null;
    return cleaned;
}

/**
 * Check if a value is a valid MongoDB ObjectId string.
 * @param {*} value - The value to check.
 * @returns {boolean} True if the value is a valid 24-character hex string.
 */
function isObjectId(value) {
    return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

/**
 * Escape special regex metacharacters in a string so it can be used safely in $regex.
 * @param {string} value - The string to escape.
 * @returns {string} The escaped string.
 */
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Check if a value matches the app's unpadded date-key format (YYYY-M-D).
 * Month and day are not zero-padded.
 * @param {*} value - The value to check.
 * @returns {boolean} True if the value is a valid date key.
 */
function isDateKey(value) {
    return typeof value === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(value);
}

/**
 * Check if a value matches the time format (HH:MM).
 * @param {*} value - The value to check.
 * @returns {boolean} True if the value is a valid time string.
 */
function isTime(value) {
    return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

module.exports = {
    asString,
    cleanText,
    isObjectId,
    escapeRegex,
    isDateKey,
    isTime
};

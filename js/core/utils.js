// Shared utility functions to avoid code duplication

/**
 * Format a date string to a readable format
 * @param {string} dateStr - Date string in format "YYYY-M-D" or "YYYY-MM-DD"
 * @returns {string} Formatted date like "Jan 15, 2024"
 */
function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split(/[-/]/);
    if (parts.length >= 3) {
        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]) - 1;
        const day = parseInt(parts[2]);
        const date = new Date(year, month, day);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    return dateStr;
}

/**
 * Sanitize input to prevent XSS attacks
 * @param {string} input - User input string
 * @returns {string} Sanitized string
 */
function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    
    // Remove HTML tags to prevent XSS
    // Note: Vue's {{ }} interpolation automatically escapes special characters,
    // so we only need to strip HTML tags here.
    return input.replace(/<[^>]*>/g, '');
}

/**
 * Format a Date object to a date key string "YYYY-M-D"
 * @param {Date} date - Date object
 * @returns {string} Date key string
 */
function getDateKey(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${year}-${month}-${day}`;
}

/**
 * Check if two Date objects represent the same calendar day
 * @param {Date} dateOne - First date
 * @param {Date} dateTwo - Second date
 * @returns {boolean} True if same day
 */
function isSameDay(dateOne, dateTwo) {
    return dateOne.getFullYear() === dateTwo.getFullYear() &&
           dateOne.getMonth() === dateTwo.getMonth() &&
           dateOne.getDate() === dateTwo.getDate();
}

/**
 * Detect the user's color scheme preference and return the Bootstrap theme value.
 * @returns {'dark'|'light'}
 */
function getTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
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

export {
    formatDate,
    sanitizeInput,
    getDateKey,
    isSameDay,
    getTheme,
    cleanText,
    isDateKey,
    isTime
};

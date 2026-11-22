/**
 * Base class for all API modules.
 *
 * Provides typed HTTP methods that always send and receive JSON,
 * throw {@link ApiError} on failure, and call a static hook on 401.
 *
 * Only pages import this module (directly or via a subclass).
 * Components never import anything from `js/api/`.
 */

import { ApiError } from './ApiError.js';

export class BaseApi {
    /**
     * @param {{baseUrl?: string, credentials?: string}} [options]
     */
    constructor({ baseUrl = '/api', credentials = 'same-origin' } = {}) {
        this.baseUrl = baseUrl;
        this.credentials = credentials;
    }

    /**
     * Callback invoked when a request receives a 401 response.
     * Commit 09 assigns the real handler. A static hook keeps `js/api/`
     * free of router and Vue imports.
     * @type {Function|null}
     */
    static onUnauthorized = null;

    /**
     * Build the full URL for a relative API path.
     * @param {string} path - Relative path (e.g. "/auth/me").
     * @returns {string}
     */
    url(path) {
        return `${this.baseUrl}${path}`;
    }

    /**
     * Core request method. Sets JSON headers, parses the response body,
     * returns `null` for 204, and throws {@link ApiError} for non-2xx.
     *
     * @param {string} method - HTTP method (GET, POST, PUT, DELETE).
     * @param {string} path - API path relative to the base URL.
     * @param {*} [body] - Optional JSON-serializable request body.
     * @param {{skipAuthRedirect?: boolean}} [options]
     * @returns {Promise<object|null>} Parsed JSON or `null` for 204.
     * @throws {ApiError}
     * @private
     */
    async request(method, path, body, options = {}) {
        let res;
        try {
            res = await fetch(this.url(path), {
                method,
                headers: { 'Content-Type': 'application/json' },
                credentials: this.credentials,
                body: body ? JSON.stringify(body) : undefined
            });
        } catch (err) {
            throw new ApiError('Network error', 0);
        }

        const status = res.status;

        // 204 No Content
        if (status === 204) {
            return null;
        }

        // Parse JSON body
        /** @type {object} */
        const data = await res.json().catch(() => ({}));

        // Non-2xx → ApiError
        if (!res.ok) {
            const error = new ApiError(
                data.error?.message || 'Request failed',
                status,
                data.error?.fields || {}
            );

            // Call the unauthorized hook on 401 unless skipped
            if (status === 401 && !options.skipAuthRedirect && typeof BaseApi.onUnauthorized === 'function') {
                BaseApi.onUnauthorized();
            }

            throw error;
        }

        return data;
    }

    /**
     * @param {string} path
     * @param {{skipAuthRedirect?: boolean}} [options]
     * @returns {Promise<object|null>}
     */
    async get(path, options) {
        return this.request('GET', path, undefined, options);
    }

    /**
     * @param {string} path
     * @param {*} [body]
     * @param {{skipAuthRedirect?: boolean}} [options]
     * @returns {Promise<object|null>}
     */
    async post(path, body, options) {
        return this.request('POST', path, body, options);
    }

    /**
     * @param {string} path
     * @param {*} [body]
     * @param {{skipAuthRedirect?: boolean}} [options]
     * @returns {Promise<object|null>}
     */
    async put(path, body, options) {
        return this.request('PUT', path, body, options);
    }

    /**
     * @param {string} path
     * @param {{skipAuthRedirect?: boolean}} [options]
     * @returns {Promise<object|null>}
     */
    async delete(path, options) {
        return this.request('DELETE', path, undefined, options);
    }
}

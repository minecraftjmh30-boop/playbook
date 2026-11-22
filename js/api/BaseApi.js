/**
 * Base class for all API modules.
 *
 * Provides a shared Firestore reference, maps Firebase error codes to
 * {@link ApiError}, and maintains a per-session cache of profiles for
 * name lookups.
 *
 * Only pages import this module (directly or via a subclass).
 * Components never import anything from `js/api/`.
 */

import { ApiError } from './ApiError.js';
import { db } from '../core/firebase.js';

export class BaseApi {
    /**
     * Callback invoked when a request receives a 401/unauthenticated error.
     * @type {Function|null}
     */
    static onUnauthorized = null;

    /**
     * Shared Firestore instance.
     */
    get firestore() {
        return db;
    }

    /**
     * Per-session cache of profiles for name lookups.
     * Keyed by uid, value is { username }.
     * @type {Map<string, object>}
     */
    static profilesCache = new Map();

    /**
     * Map Firebase error codes to HTTP-like status codes.
     * @param {string} code - Firebase error code.
     * @returns {number}
     */
    static mapStatus(code) {
        const map = {
            'permission-denied': 403,
            'not-found': 404,
            'unauthenticated': 401,
            'already-exists': 409,
            'invalid-argument': 400,
            'failed-precondition': 400,
            'aborted': 409,
            'out-of-range': 400,
            'unavailable': 503,
            'internal': 500,
            'data-loss': 500
        };
        return map[code] || 500;
    }

    /**
     * Convert a Firebase error to an ApiError.
     * @param {Error} err - Firebase error.
     * @param {{skipAuthRedirect?: boolean}} [options]
     * @returns {ApiError}
     */
    static toApiError(err, options = {}) {
        const status = BaseApi.mapStatus(err.code);
        const apiError = new ApiError(err.message || 'Firestore error', status);
        apiError.code = err.code;

        // Call the unauthorized hook on 401 unless skipped
        if (status === 401 && !options.skipAuthRedirect && typeof BaseApi.onUnauthorized === 'function') {
            BaseApi.onUnauthorized();
        }

        return apiError;
    }

    /**
     * Look up a username from the profiles cache or fetch it from Firestore.
     * @param {string} uid - User ID.
     * @returns {Promise<string>}
     */
    static async getProfileName(uid) {
        if (BaseApi.profilesCache.has(uid)) {
            return BaseApi.profilesCache.get(uid).username || '';
        }
        try {
            const { doc, getDoc } = await import('firebase/firestore');
            const snap = await getDoc(doc(db, 'profiles', uid));
            if (snap.exists()) {
                const data = snap.data();
                BaseApi.profilesCache.set(uid, data);
                return data.username || '';
            }
        } catch {
            // Ignore — return empty name
        }
        return '';
    }

    /**
     * Clear the profiles cache (e.g. on logout).
     */
    static clearCache() {
        BaseApi.profilesCache.clear();
    }
}

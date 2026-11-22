/**
 * Central authentication state and session helpers.
 *
 * Provides a reactive `auth` object that the rest of the app reads
 * to know whether a user is signed in. Only this module imports
 * `AuthApi`; pages call the functions exported here.
 */

import { reactive } from 'vue';
import { AuthApi } from '../api/AuthApi.js';

/**
 * Reactive authentication state.
 * @type {{user: import('../models/User.js').User|null, ready: boolean}}
 */
export const auth = reactive({
    user: null,
    ready: false
});

const api = new AuthApi();

/**
 * Cached promise so that parallel calls to `restoreSession()` share
 * a single network request.
 * @type {Promise<import('../models/User.js').User>|null}
 */
let restorePromise = null;

/**
 * Restore the session by calling `GET /api/auth/me`.
 *
 * Caches the promise so parallel callers (e.g. two components that
 * mount before navigation settles) share one request.
 *
 * @returns {Promise<import('../models/User.js').User|null>}
 */
export async function restoreSession() {
    if (restorePromise) {
        return restorePromise;
    }
    restorePromise = (async () => {
        try {
            const user = await api.me();
            auth.user = user;
            return user;
        } finally {
            auth.ready = true;
            restorePromise = null;
        }
    })();
    return restorePromise;
}

/**
 * Log in with email and password.
 *
 * Always clears `auth.user` first so a failed login does not leave
 * a stale user visible for a moment.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<import('../models/User.js').User>}
 */
export async function login(email, password) {
    auth.user = null;
    const user = await api.login(email, password);
    auth.user = user;
    return user;
}

/**
 * Create a new account and log in.
 *
 * @param {string} username
 * @param {string} email
 * @param {string} password
 * @returns {Promise<import('../models/User.js').User>}
 */
export async function signup(username, email, password) {
    auth.user = null;
    const user = await api.signup(username, email, password);
    auth.user = user;
    return user;
}

/**
 * Log out and clear local state.
 *
 * Clears `auth.user` even if the request fails, so the UI never
 * shows a user after logout is initiated.
 */
export async function logout() {
    try {
        await api.logout();
    } finally {
        auth.user = null;
    }
}

/**
 * @returns {boolean} True if the current user is an admin.
 */
export function isAdmin() {
    return auth.user !== null && auth.user.isAdmin;
}

/**
 * Central authentication state and session helpers.
 *
 * Provides a reactive `auth` object that the rest of the app reads
 * to know whether a user is signed in. Integrates with Firebase Auth
 * state listener instead of HTTP session restore.
 */

import { reactive } from 'vue';
import { AuthApi } from '../api/AuthApi.js';
import { BaseApi } from '../api/BaseApi.js';
import { onAuthStateChanged } from 'firebase/auth';
import { auth as firebaseAuth } from '../core/firebase.js';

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
 * a single auth state check.
 * @type {Promise<import('../models/User.js').User>|null}
 */
let restorePromise = null;

/**
 * Restore the session using Firebase Auth state listener.
 *
 * Caches the promise so parallel callers share one request.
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
 * Log in with a Google account.
 * @returns {Promise<import('../models/User.js').User>}
 */
export async function loginWithGoogle() {
    auth.user = null;
    const user = await api.loginWithGoogle();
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
        BaseApi.clearCache();
    }
}

/**
 * @returns {boolean} True if the current user is an admin.
 */
export function isAdmin() {
    return auth.user !== null && auth.user.isAdmin;
}

/**
 * Watch Firebase Auth state changes and update reactive auth.user.
 * This is called once at app startup to keep auth state in sync
 * if the user logs out from another tab.
 */
export function watchAuthState() {
    onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
        if (!firebaseUser && auth.user !== null) {
            // User was signed out (possibly from another tab)
            auth.user = null;
            BaseApi.clearCache();
        }
    });
}

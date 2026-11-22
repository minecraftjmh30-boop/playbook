/**
 * API client for authentication endpoints.
 *
 * Wraps `/api/auth/*` and returns {@link User} instances through
 * {@link ModelFactory} so the caller never sees raw JSON.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';

export class AuthApi extends BaseApi {
    /**
     * Create a new account.
     * @param {string} username - Desired display name (3–24 characters).
     * @param {string} email - Email address.
     * @param {string} password - Password (8–72 characters).
     * @returns {Promise<User>} The created user.
     */
    async signup(username, email, password) {
        const data = await this.post('/auth/signup', { username, email, password });
        return ModelFactory.user(data.user);
    }

    /**
     * Log in with email and password.
     * @param {string} email
     * @param {string} password
     * @returns {Promise<User>} The authenticated user.
     */
    async login(email, password) {
        const data = await this.post('/auth/login', { email, password });
        return ModelFactory.user(data.user);
    }

    /**
     * Log out and clear the session cookie.
     * @returns {Promise<void>}
     */
    async logout() {
        await this.post('/auth/logout');
    }

    /**
     * Fetch the current authenticated user.
     *
     * Passes `skipAuthRedirect` so a 401 does not trigger the
     * global unauthorized handler during session restore.
     * Resolves to `null` when the session is invalid.
     *
     * @returns {Promise<User|null>} The current user or `null`.
     */
    async me() {
        try {
            const data = await this.get('/auth/me', { skipAuthRedirect: true });
            return ModelFactory.user(data.user);
        } catch (err) {
            if (err.isUnauthorized) {
                return null;
            }
            throw err;
        }
    }
}

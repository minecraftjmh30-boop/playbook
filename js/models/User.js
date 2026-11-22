/**
 * A Playbook user.
 *
 * Wraps the raw user data and provides friend management methods.
 * After the API migration the `friends` array holds `{ id, name }` objects
 * instead of plain strings.
 */
import { BaseModel } from './BaseModel.js';

export class User extends BaseModel {
    /**
     * @param {object} [data]
     * @param {string} [data.id] - User ID (string from the API, or legacy numeric).
     * @param {string} [data.name] - Display name.
     * @param {string} [data.email] - Email address.
     * @param {string} [data.dateJoined] - Date the user joined.
     * @param {string} [data.friendCode] - Unique friend code for adding this user.
     * @param {Array<{id: string, name: string}>} [data.friends] - Friend objects (or legacy string array).
     * @param {string} [data.role] - Account role ('user' or 'admin').
     * @param {{theme: string, useLocation: boolean}} [data.settings] - User preferences.
     * @param {boolean} [data.disabled] - Whether the account has been disabled.
     */
    constructor({ id = '', name = '', email = '', dateJoined = '', friendCode = '', friends = [], role = 'user', settings = { theme: 'auto', useLocation: true }, disabled = false } = {}) {
        super();
        this.id = String(id);
        this.name = name;
        this.email = email;
        this.dateJoined = dateJoined;
        this.friendCode = friendCode;
        this.friends = friends;
        this.role = role;
        this.settings = settings;
        this.disabled = disabled;
    }

    /**
     * @returns {boolean} True if this user has the admin role.
     */
    get isAdmin() {
        return this.role === 'admin';
    }

    /**
     * Normalize a friend entry to an `{ id, name }` object.
     * Handles both the new object format and the legacy string format.
     * @param {*} friend - A friend object or a plain string.
     * @returns {{id: string, name: string}}
     * @private
     */
    _normalizeFriend(friend) {
        if (typeof friend === 'string') {
            return { id: friend, name: friend };
        }
        return { id: String(friend.id), name: friend.name || '' };
    }

    /**
     * Check whether a user ID is in the friends list.
     * @param {string} id - Friend ID to check.
     * @returns {boolean}
     */
    hasFriend(id) {
        return this.friends.some(f => this._normalizeFriend(f).id === String(id));
    }

    /**
     * Remove a friend by ID.
     * @param {string} id - Friend ID to remove.
     * @returns {boolean} True if the friend was found and removed.
     */
    removeFriend(id) {
        const stringId = String(id);
        const originalLength = this.friends.length;
        this.friends = this.friends.filter(f => this._normalizeFriend(f).id !== stringId);
        return this.friends.length < originalLength;
    }

    /**
     * Search friends by query string (case-insensitive partial match on name).
     * Used by both ProfileFriends and InviteFriendsModal.
     * @param {string} query - Search query.
     * @returns {Array<{id: string, name: string}>} Matching friends as id/name pairs.
     */
    searchFriends(query) {
        const normalized = this.friends.map(f => this._normalizeFriend(f));
        if (!query) {
            return normalized;
        }
        const lower = query.toLowerCase();
        return normalized.filter(f => f.name.toLowerCase().includes(lower));
    }

    /**
     * Build a User instance from API JSON.
     *
     * Maps the server field names to the model's legacy names:
     * `username` → `name`, `createdAt` → `dateJoined`.
     *
     * @param {object} json - User object from the API response.
     * @returns {User}
     */
    static fromApi(json) {
        return new User({
            id: json.id,
            name: json.username,
            email: json.email,
            dateJoined: json.createdAt,
            friendCode: json.friendCode,
            friends: (json.friends || []).map(f => ({ id: f.id, name: f.username })),
            role: json.role || 'user',
            settings: json.settings || { theme: 'auto', useLocation: true },
            disabled: json.disabled || false
        });
    }

    /**
     * Load a user from the debug JSON endpoint.
     * Replaces the duplicated fetch logic in ProfilePage and HuddlePage.
     * (Removed in commit 08 when real login replaces debug logins.)
     * @param {string} userId - User ID to load.
     * @returns {Promise<User>}
     */
    static async load(userId) {
        const response = await fetch(`/debug/debugLogins/${userId}/userInfo.json`);
        if (!response.ok) {
            throw new Error(`Failed to fetch user info for ${userId}`);
        }
        const data = await response.json();
        return new User({
            id: userId,
            name: data.name,
            email: data.email,
            dateJoined: data.dateJoined,
            friendCode: data.friendCode,
            friends: data.friends || []
        });
    }
}

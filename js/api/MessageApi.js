/**
 * API client for message endpoints.
 *
 * Wraps `/api/huddles/:id/messages/*` and returns message instances through
 * {@link ModelFactory} so the caller never sees raw JSON.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';

export class MessageApi extends BaseApi {
    /**
     * List messages for a huddle.
     * Supports polling via `after` (ISO date, returns newer messages)
     * and paging back via `before` with `limit`.
     *
     * @param {string} huddleId - Huddle ID.
     * @param {object} [options] - Query options.
     * @param {string} [options.after] - ISO date; return messages newer than this.
     * @param {string} [options.before] - ISO date; return messages older than this.
     * @param {number} [options.limit] - Max messages to return (1-100).
     * @returns {Promise<Array>} Array of message instances (ChatMessage or SystemMessage).
     */
    async list(huddleId, options = {}) {
        const params = new URLSearchParams();
        if (options.after) params.set('after', options.after);
        if (options.before) params.set('before', options.before);
        if (options.limit) params.set('limit', options.limit);

        const query = params.toString();
        const path = `/huddles/${huddleId}/messages${query ? `?${query}` : ''}`;
        const data = await this.get(path);
        return ModelFactory.list(data.messages, ModelFactory.message);
    }

    /**
     * Send a chat message to a huddle.
     *
     * @param {string} huddleId - Huddle ID.
     * @param {string} text - Message text.
     * @returns {Promise<object>} The created message instance.
     */
    async send(huddleId, text) {
        const data = await this.post(`/huddles/${huddleId}/messages`, { text });
        return ModelFactory.message(data.message);
    }

    /**
     * Delete a chat message by ID.
     * Only the author or huddle owner may delete. System messages cannot be deleted.
     *
     * @param {string} huddleId - Parent huddle ID.
     * @param {string} messageId - Message ID to delete.
     * @returns {Promise<void>}
     */
    async remove(huddleId, messageId) {
        await this.delete(`/huddles/${huddleId}/messages/${messageId}`);
    }
}

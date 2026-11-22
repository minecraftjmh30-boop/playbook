/**
 * API client for huddle endpoints.
 *
 * Wraps `/api/huddles/*` and returns {@link Huddle} instances through
 * {@link ModelFactory} so the caller never sees raw JSON.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';

export class HuddleApi extends BaseApi {
    /**
     * List all huddles where the current user is a participant.
     * @returns {Promise<import('../models/Huddle.js').Huddle[]>}
     */
    async list() {
        const data = await this.get('/huddles');
        return ModelFactory.list(data.huddles, ModelFactory.huddle);
    }

    /**
     * Get a single huddle by ID.
     * @param {string} id - Huddle ID.
     * @returns {Promise<import('../models/Huddle.js').Huddle>}
     */
    async get(id) {
        const data = await this.get(`/huddles/${id}`);
        return ModelFactory.huddle(data.huddle);
    }

    /**
     * Create a new huddle.
     * @param {import('../models/Huddle.js').Huddle} huddle - The huddle to create.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The created huddle.
     */
    async create(huddle) {
        const data = await this.post('/huddles', {
            name: huddle.name,
            description: huddle.description,
            location: huddle.location,
            startDate: huddle.startDate,
            endDate: huddle.endDate
        });
        return ModelFactory.huddle(data.huddle);
    }

    /**
     * Update an existing huddle.
     * @param {import('../models/Huddle.js').Huddle} huddle - The huddle to update.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The updated huddle.
     */
    async update(huddle) {
        const data = await this.put(`/huddles/${huddle.id}`, {
            name: huddle.name,
            description: huddle.description,
            location: huddle.location,
            startDate: huddle.startDate,
            endDate: huddle.endDate,
            selectedDates: huddle.selectedDates
        });
        return ModelFactory.huddle(data.huddle);
    }

    /**
     * Delete a huddle by ID.
     * @param {string} id - Huddle ID.
     * @returns {Promise<void>}
     */
    async remove(id) {
        await this.delete(`/huddles/${id}`);
    }

    /**
     * Join a huddle by code.
     * @param {string} code - The 5-character join code.
     * @returns {Promise<{huddle: import('../models/Huddle.js').Huddle, joined: boolean}>}
     */
    async join(code) {
        const data = await this.post('/huddles/join', { code });
        return {
            huddle: ModelFactory.huddle(data.huddle),
            joined: data.joined
        };
    }

    /**
     * Remove a participant from a huddle. Owner only.
     * @param {string} huddleId - Huddle ID.
     * @param {string} userId - User ID to remove.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The updated huddle.
     */
    async removeParticipant(huddleId, userId) {
        const data = await this.delete(`/huddles/${huddleId}/participants/${userId}`);
        // Owner remove returns { huddle }, so parse it
        if (data && data.huddle) {
            return ModelFactory.huddle(data.huddle);
        }
        // If no body returned, the caller should reload
        return null;
    }

    /**
     * Leave a huddle. Member removes themselves.
     * @param {string} huddleId - Huddle ID.
     * @param {string} userId - The user's own ID.
     * @returns {Promise<void>}
     */
    async leave(huddleId, userId) {
        await this.delete(`/huddles/${huddleId}/participants/${userId}`);
    }

    /**
     * Invite a friend to join a huddle. Owner only.
     * @param {string} huddleId - Huddle ID.
     * @param {string} userId - User ID of the friend to invite.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The updated huddle.
     */
    async invite(huddleId, userId) {
        const data = await this.post(`/huddles/${huddleId}/invite`, { userId });
        return ModelFactory.huddle(data.huddle);
    }
}

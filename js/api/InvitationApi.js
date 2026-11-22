/**
 * API client for invitation endpoints.
 *
 * Wraps `/api/invitations/*` and returns model instances through
 * {@link ModelFactory} so the caller never sees raw JSON.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';

export class InvitationApi extends BaseApi {
    /**
     * List pending invitations for the current user.
     * @returns {Promise<Array>} Array of Invitation instances.
     */
    async list() {
        const data = await this.get('/invitations');
        return ModelFactory.list(data.invitations, ModelFactory.invitation);
    }

    /**
     * Accept a pending invitation.
     * Adds the user to the huddle and returns the joined huddle.
     * @param {string} id - Invitation ID.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The huddle the user joined.
     */
    async accept(id) {
        const data = await this.post(`/invitations/${id}/accept`);
        return ModelFactory.huddle(data.huddle);
    }

    /**
     * Decline a pending invitation.
     * @param {string} id - Invitation ID.
     * @returns {Promise<void>}
     */
    async decline(id) {
        await this.post(`/invitations/${id}/decline`);
    }
}

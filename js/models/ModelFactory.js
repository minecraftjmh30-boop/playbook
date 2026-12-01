/**
 * Factory that converts plain API JSON into model instances.
 *
 * Keeps `js/api/` free of model imports: API classes call the static
 * factory methods instead of instantiating models directly.
 */

import { User } from './User.js';
import { Huddle } from './Huddle.js';
import { Invitation } from './Invitation.js';
import { ChatMessage } from './messages/ChatMessage.js';
import { SystemMessage } from './messages/SystemMessage.js';
import { Schedule } from '../collections/Schedule.js';
import { Weather } from './Weather.js';

export class ModelFactory {
    /**
     * Build a User instance from API JSON.
     * @param {object} json - User object from the API response.
     * @returns {User}
     */
    static user(json) {
        return User.fromApi(json);
    }

    /**
     * Build a Huddle instance from API JSON.
     * @param {object} json - Huddle object from the API response.
     * @returns {Huddle}
     */
    static huddle(json) {
        return Huddle.fromApi(json);
    }

    /**
     * Build a message instance from API JSON.
     * Returns SystemMessage when type is 'system', otherwise ChatMessage.
     * @param {object} json - Message object from the API response.
     * @returns {ChatMessage|SystemMessage}
     */
    static message(json) {
        if (json.system || json.type === 'system') {
            return new SystemMessage(json);
        }
        return new ChatMessage(json);
    }

    /**
     * Build an Invitation instance from API JSON.
     * @param {object} json - Invitation object from the API response.
     * @returns {Invitation}
     */
    static invitation(json) {
        return Invitation.fromApi(json);
    }

    /**
     * Build a Schedule instance from API JSON.
     * @param {object} json - Schedule object from the API response.
     * @returns {Schedule}
     */
    static schedule(json) {
        return Schedule.fromApi(json);
    }

    /**
     * Build a Weather instance from API data.
     * @param {object} json - Weather data.
     * @returns {Weather}
     */
    static weather(json) {
        return Weather.fromApi(json);
    }

    /**
     * Build an array of model instances from an array of JSON objects.
     * @param {object[]} items - Array of plain JSON objects.
     * @param {Function} builder - Static factory method (e.g. ModelFactory.user).
     * @returns {any[]} Array of model instances.
     */
    static list(items, builder) {
        return items.map(builder);
    }
}

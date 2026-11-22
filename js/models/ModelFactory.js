/**
 * Factory that converts plain API JSON into model instances.
 *
 * Keeps `js/api/` free of model imports: API classes call the static
 * factory methods instead of instantiating models directly.
 * More builders will be added as new API endpoints land.
 */

import { User } from './User.js';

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
     * Build an array of model instances from an array of JSON objects.
     * @param {object[]} items - Array of plain JSON objects.
     * @param {Function} builder - Static factory method (e.g. ModelFactory.user).
     * @returns {any[]} Array of model instances.
     */
    static list(items, builder) {
        return items.map(builder);
    }
}

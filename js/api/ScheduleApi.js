/**
 * API client for schedule endpoints.
 *
 * Wraps `/api/schedule` and `/api/huddles/:id/schedules`, returning
 * {@link Schedule} instances so the caller never sees raw JSON.
 */

import { BaseApi } from './BaseApi.js';
import { Schedule } from '../collections/Schedule.js';

export class ScheduleApi extends BaseApi {
    /**
     * Get the current user's schedule.
     * @returns {Promise<Schedule>} The user's schedule.
     */
    async get() {
        const data = await this.get('/schedule');
        return Schedule.fromApi(data);
    }

    /**
     * Save the current user's schedule.
     * @param {Schedule} schedule - The schedule to save.
     * @returns {Promise<Schedule>} The saved schedule.
     */
    async save(schedule) {
        const apiData = schedule.toApi();
        const data = await this.put('/schedule', apiData);
        return Schedule.fromApi(data);
    }

    /**
     * Get schedules for all participants of a huddle.
     * Returns an object of Schedule instances keyed by user ID.
     * @param {string} huddleId - Huddle ID.
     * @returns {Promise<Object<string, Schedule>>} Schedules keyed by user ID.
     */
    async forHuddle(huddleId) {
        const data = await this.get(`/huddles/${huddleId}/schedules`);
        const schedules = {};
        for (const [userId, rawEntries] of Object.entries(data)) {
            schedules[userId] = Schedule.fromApi({ entries: rawEntries });
        }
        return schedules;
    }
}

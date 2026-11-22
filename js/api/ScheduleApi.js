/**
 * API client for schedule endpoints.
 *
 * Uses Firestore directly instead of HTTP endpoints.
 * Returns {@link Schedule} instances.
 */

import { BaseApi } from './BaseApi.js';
import { Schedule } from '../collections/Schedule.js';
import { auth } from '../core/firebase.js';
import {
    doc,
    getDoc,
    setDoc,
    collection,
    getDocs,
    query,
    where
} from 'firebase/firestore';

export class ScheduleApi extends BaseApi {
    /**
     * Get the current user's schedule.
     * @returns {Promise<Schedule>} The user's schedule.
     */
    async get() {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const snap = await getDoc(doc(this.firestore, 'schedules', user.uid));
            if (!snap.exists()) {
                return Schedule.fromApi({ entries: [] });
            }
            return Schedule.fromApi(snap.data());
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Save the current user's schedule.
     * @param {Schedule} schedule - The schedule to save.
     * @returns {Promise<Schedule>} The saved schedule.
     */
    async save(schedule) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const apiData = schedule.toApi();
            await setDoc(doc(this.firestore, 'schedules', user.uid), apiData);
            return Schedule.fromApi(apiData);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Get schedules for all participants of a huddle.
     * Returns an object of Schedule instances keyed by user ID.
     * @param {string} huddleId - Huddle ID.
     * @returns {Promise<Object<string, Schedule>>} Schedules keyed by user ID.
     */
    async forHuddle(huddleId) {
        try {
            // Get huddle to find members
            const huddleDoc = await getDoc(doc(this.firestore, 'huddles', huddleId));
            if (!huddleDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }

            const members = huddleDoc.data().members || [];
            const schedules = {};

            // Fetch each member's schedule
            for (const uid of members) {
                const snap = await getDoc(doc(this.firestore, 'schedules', uid));
                if (snap.exists()) {
                    schedules[uid] = Schedule.fromApi(snap.data());
                } else {
                    schedules[uid] = Schedule.fromApi({ entries: [] });
                }
            }

            return schedules;
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }
}

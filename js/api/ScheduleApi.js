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
    deleteDoc,
    collection,
    getDocs,
    writeBatch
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
            const shares = await getDocs(collection(this.firestore, 'schedules', user.uid, 'shares'));
            const batch = writeBatch(this.firestore);
            batch.set(doc(this.firestore, 'schedules', user.uid), apiData);
            for (const share of shares.docs) {
                batch.set(share.ref, apiData);
            }
            await batch.commit();
            return Schedule.fromApi(apiData);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Share or stop sharing the current user's schedule with a huddle.
     * @param {string} huddleId - Huddle ID.
     * @param {boolean} enabled - Whether the huddle should see the schedule.
     * @returns {Promise<void>}
     */
    async shareWithHuddle(huddleId, enabled) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const shareRef = doc(this.firestore, 'schedules', user.uid, 'shares', huddleId);
            if (!enabled) {
                await deleteDoc(shareRef);
                return;
            }

            const scheduleSnap = await getDoc(doc(this.firestore, 'schedules', user.uid));
            const schedule = Schedule.fromApi(scheduleSnap.exists() ? scheduleSnap.data() : { entries: [] });
            await setDoc(shareRef, schedule.toApi());
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Check whether the current user's schedule is shared with a huddle.
     * @param {string} huddleId - Huddle ID.
     * @returns {Promise<boolean>}
     */
    async isSharedWithHuddle(huddleId) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const snap = await getDoc(doc(this.firestore, 'schedules', user.uid, 'shares', huddleId));
            return snap.exists();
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
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            // Get huddle to find members
            const huddleDoc = await getDoc(doc(this.firestore, 'huddles', huddleId));
            if (!huddleDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }

            const members = huddleDoc.data().members || [];
            const schedules = {};

            // Fetch each member's schedule
            for (const uid of members) {
                const scheduleRef = uid === user.uid
                    ? doc(this.firestore, 'schedules', uid)
                    : doc(this.firestore, 'schedules', uid, 'shares', huddleId);
                const snap = await getDoc(scheduleRef);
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

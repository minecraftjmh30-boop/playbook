/**
 * API client for message endpoints.
 *
 * Uses Firestore directly instead of HTTP endpoints.
 * Returns message instances through {@link ModelFactory}.
 * Provides live subscription via onSnapshot.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';
import { auth } from '../core/firebase.js';
import {
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    query,
    orderBy,
    limit as firestoreLimit,
    onSnapshot,
    serverTimestamp
} from 'firebase/firestore';

export class MessageApi extends BaseApi {
    /**
     * List messages for a huddle.
     * @param {string} huddleId - Huddle ID.
     * @param {object} [options] - Query options.
     * @param {number} [options.limit] - Max messages to return (1-100).
     * @returns {Promise<Array>} Array of message instances.
     */
    async list(huddleId, options = {}) {
        try {
            let q = query(
                collection(this.firestore, `huddles/${huddleId}/messages`),
                orderBy('sentAt', 'asc')
            );

            if (options.limit) {
                q = query(q, firestoreLimit(options.limit));
            }

            const snap = await getDocs(q);
            const messages = [];
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                messages.push(ModelFactory.message({
                    id: docSnap.id,
                    ...data
                }));
            }
            return messages;
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Send a chat message to a huddle.
     * @param {string} huddleId - Huddle ID.
     * @param {string} text - Message text.
     * @returns {Promise<object>} The created message instance.
     */
    async send(huddleId, text) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const msgData = {
                type: 'chat',
                sender: user.uid,
                text,
                sentAt: serverTimestamp()
            };

            const msgRef = doc(collection(this.firestore, `huddles/${huddleId}/messages`));
            await setDoc(msgRef, msgData);

            return ModelFactory.message({
                id: msgRef.id,
                ...msgData,
                sentAt: new Date().toISOString()
            });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Delete a chat message by ID.
     * @param {string} huddleId - Parent huddle ID.
     * @param {string} messageId - Message ID to delete.
     * @returns {Promise<void>}
     */
    async remove(huddleId, messageId) {
        try {
            await deleteDoc(doc(this.firestore, `huddles/${huddleId}/messages`, messageId));
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Subscribe to real-time message updates for a huddle.
     * Uses onSnapshot for live updates instead of polling.
     * @param {string} huddleId - Huddle ID.
     * @param {Function} callback - Called with array of message instances on each update.
     * @returns {Function} Unsubscribe function.
     */
    subscribe(huddleId, callback) {
        return onSnapshot(
            query(
                collection(this.firestore, `huddles/${huddleId}/messages`),
                orderBy('sentAt', 'asc')
            ),
            (snapshot) => {
                const messages = [];
                for (const docSnap of snapshot.docs) {
                    const data = docSnap.data();
                    messages.push(ModelFactory.message({
                        id: docSnap.id,
                        ...data
                    }));
                }
                callback(messages);
            },
            (error) => {
                console.error('Message subscription error:', error);
            }
        );
    }
}

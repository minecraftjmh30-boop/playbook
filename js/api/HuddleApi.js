/**
 * API client for huddle endpoints.
 *
 * Uses Firestore directly instead of HTTP endpoints.
 * Returns {@link Huddle} instances through {@link ModelFactory}.
 * Derives `participants` as `members` minus `owner` so the JSON shape
 * the models expect is unchanged.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';
import { auth } from '../core/firebase.js';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    arrayUnion,
    writeBatch,
    query,
    where,
    orderBy
} from 'firebase/firestore';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CODE_LENGTH = 5;

/**
 * Generate a random 5-character uppercase huddle join code.
 * @returns {string}
 */
function generateCode() {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
        code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    return code;
}

/**
 * Convert Firestore huddle data to the shape expected by the Huddle model.
 * Derives `participants` as `members` minus `owner`, and populates `memberNames`.
 * @param {string} huddleId
 * @param {object} data - Raw Firestore document data.
 * @returns {Promise<object>}
 */
async function toHuddleModel(huddleId, data) {
    const members = data.members || [];
    const owner = data.owner;
    const participants = members.filter(m => m !== owner);

    // Build memberNames map
    const memberNames = {};
    for (const uid of members) {
        const name = await BaseApi.getProfileName(uid);
        memberNames[uid] = name;
    }

    return {
        id: huddleId,
        name: data.name,
        description: data.description || '',
        location: data.location || 'Virtual',
        status: data.status || 'Planning',
        code: data.code,
        owner,
        participants,
        pendingInvites: data.pendingInvites || [],
        selectedDates: data.selectedDates || [],
        messages: [],
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        memberNames,
        createdAt: data.createdAt,
        geo: data.geo || null
    };
}

export class HuddleApi extends BaseApi {
    /**
     * List all huddles where the current user is a member.
     * @returns {Promise<import('../models/Huddle.js').Huddle[]>}
     */
    async list() {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const snap = await getDocs(query(
                collection(this.firestore, 'huddles'),
                where('members', 'array-contains', user.uid),
                orderBy('createdAt', 'desc')
            ));

            const huddles = [];
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                const model = await toHuddleModel(docSnap.id, data);
                huddles.push(ModelFactory.huddle(model));
            }
            return huddles;
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Get a single huddle by ID.
     * @param {string} id - Huddle ID.
     * @returns {Promise<import('../models/Huddle.js').Huddle>}
     */
    async get(id) {
        try {
            const snap = await getDoc(doc(this.firestore, 'huddles', id));
            if (!snap.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }
            const data = snap.data();
            const model = await toHuddleModel(id, data);
            return ModelFactory.huddle(model);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Create a new huddle.
     * Writes huddle + huddleCodes in a batch.
     * @param {import('../models/Huddle.js').Huddle} huddle - The huddle to create.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The created huddle.
     */
    async create(huddle) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const uid = user.uid;
            const code = generateCode();
            const now = new Date().toISOString();
            const huddleId = doc(collection(this.firestore, 'huddles')).id;

            const huddleData = {
                name: huddle.name,
                description: huddle.description || '',
                location: huddle.location || 'Virtual',
                status: 'Planning',
                code,
                owner: uid,
                members: [uid],
                pendingInvites: [],
                selectedDates: huddle.selectedDates || [],
                startDate: huddle.startDate || null,
                endDate: huddle.endDate || null,
                createdAt: now
            };

            // Write huddle and huddleCodes in a batch
            const batch = writeBatch(this.firestore);
            batch.set(doc(this.firestore, 'huddles', huddleId), huddleData);
            batch.set(doc(this.firestore, 'huddleCodes', code), { huddleId });
            await batch.commit();

            const model = await toHuddleModel(huddleId, huddleData);
            return ModelFactory.huddle(model);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Update an existing huddle.
     * @param {import('../models/Huddle.js').Huddle} huddle - The huddle to update.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The updated huddle.
     */
    async update(huddle) {
        try {
            const updateData = {
                name: huddle.name,
                description: huddle.description,
                location: huddle.location,
                startDate: huddle.startDate,
                endDate: huddle.endDate,
                selectedDates: huddle.selectedDates || []
            };

            await updateDoc(doc(this.firestore, 'huddles', huddle.id), updateData);

            const snap = await getDoc(doc(this.firestore, 'huddles', huddle.id));
            const data = snap.data();
            const model = await toHuddleModel(huddle.id, data);
            return ModelFactory.huddle(model);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Delete a huddle by ID.
     * Removes huddle, messages, code, and invitations.
     * @param {string} id - Huddle ID.
     * @returns {Promise<void>}
     */
    async remove(id) {
        try {
            // Get huddle data for the code
            const snap = await getDoc(doc(this.firestore, 'huddles', id));
            if (!snap.exists()) return;
            const data = snap.data();

            const batch = writeBatch(this.firestore);

            // Delete huddle
            batch.delete(doc(this.firestore, 'huddles', id));

            // Delete huddle code
            if (data.code) {
                batch.delete(doc(this.firestore, 'huddleCodes', data.code));
            }

            // Delete messages subcollection
            const messagesSnap = await getDocs(collection(this.firestore, `huddles/${id}/messages`));
            messagesSnap.forEach(msgDoc => {
                batch.delete(doc(this.firestore, `huddles/${id}/messages`, msgDoc.id));
            });

            await batch.commit();
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Join a huddle by code.
     * Looks up huddleCodes, then atomically writes a join record and adds the caller to members.
     * @param {string} code - The 5-character join code.
     * @returns {Promise<{huddle: import('../models/Huddle.js').Huddle, joined: boolean}>}
     */
    async join(code) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const uid = user.uid;

            // Look up huddle code
            const codeDoc = await getDoc(doc(this.firestore, 'huddleCodes', code.toUpperCase()));
            if (!codeDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle code not found' });
            }

            const huddleId = codeDoc.data().huddleId;
            const huddleRef = doc(this.firestore, 'huddles', huddleId);
            let alreadyMember = false;
            try {
                const huddleDoc = await getDoc(huddleRef);
                if (!huddleDoc.exists()) {
                    throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
                }
                alreadyMember = (huddleDoc.data().members || []).includes(uid);
            } catch (err) {
                if (err.code !== 'permission-denied') throw err;
            }

            if (!alreadyMember) {
                // Add to members and write joins document
                const batch = writeBatch(this.firestore);
                batch.set(doc(this.firestore, `huddles/${huddleId}/joins/${uid}`), {
                    code: code.toUpperCase()
                });
                batch.update(huddleRef, {
                    members: arrayUnion(uid)
                });
                await batch.commit();
            }

            // Reload huddle
            const updatedSnap = await getDoc(doc(this.firestore, 'huddles', huddleId));
            const updatedData = updatedSnap.data();
            const model = await toHuddleModel(huddleId, updatedData);

            return {
                huddle: ModelFactory.huddle(model),
                joined: !alreadyMember
            };
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Remove a participant from a huddle. Owner only.
     * @param {string} huddleId - Huddle ID.
     * @param {string} userId - User ID to remove.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The updated huddle.
     */
    async removeParticipant(huddleId, userId) {
        try {
            const huddleDoc = await getDoc(doc(this.firestore, 'huddles', huddleId));
            if (!huddleDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }

            const data = huddleDoc.data();
            const newMembers = (data.members || []).filter(m => m !== userId);
            const newPending = (data.pendingInvites || []).filter(m => m !== userId);

            await updateDoc(doc(this.firestore, 'huddles', huddleId), {
                members: newMembers,
                pendingInvites: newPending
            });

            const updatedSnap = await getDoc(doc(this.firestore, 'huddles', huddleId));
            const updatedData = updatedSnap.data();
            const model = await toHuddleModel(huddleId, updatedData);
            return ModelFactory.huddle(model);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Leave a huddle. Non-owner members remove themselves.
     * @param {string} huddleId - Huddle ID.
     * @param {string} userId - The user's own ID.
     * @returns {Promise<void>}
     */
    async leave(huddleId, userId) {
        try {
            const user = auth.currentUser;
            if (!user || user.uid !== userId) {
                throw BaseApi.toApiError({ code: 'permission-denied', message: 'Cannot leave a huddle for another user' });
            }

            const huddleRef = doc(this.firestore, 'huddles', huddleId);
            const huddleDoc = await getDoc(huddleRef);
            if (!huddleDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }

            const data = huddleDoc.data();
            const members = data.members || [];
            if (data.owner === userId || !members.includes(userId)) return;

            await updateDoc(huddleRef, { members: members.filter(member => member !== userId) });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Invite a friend to join a huddle. Owner only.
     * Writes invitation and adds to pendingInvites.
     * @param {string} huddleId - Huddle ID.
     * @param {string} userId - User ID of the friend to invite.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The updated huddle.
     */
    async invite(huddleId, userId) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const huddleDoc = await getDoc(doc(this.firestore, 'huddles', huddleId));
            if (!huddleDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }

            const data = huddleDoc.data();

            // Check if already a member
            if ((data.members || []).includes(userId)) {
                const model = await toHuddleModel(huddleId, data);
                return ModelFactory.huddle(model);
            }

            const batch = writeBatch(this.firestore);

            // Add to pendingInvites
            const pendingInvites = [...(data.pendingInvites || []), userId];
            batch.update(doc(this.firestore, 'huddles', huddleId), { pendingInvites });

            // Write invitation
            const invitationId = `${huddleId}_${userId}`;
            const fromName = await BaseApi.getProfileName(user.uid);
            batch.set(doc(this.firestore, 'invitations', invitationId), {
                huddle: huddleId,
                huddleName: data.name,
                from: user.uid,
                fromName,
                to: userId,
                status: 'pending',
                createdAt: new Date().toISOString()
            });

            await batch.commit();

            const updatedSnap = await getDoc(doc(this.firestore, 'huddles', huddleId));
            const updatedData = updatedSnap.data();
            const model = await toHuddleModel(huddleId, updatedData);
            return ModelFactory.huddle(model);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }
}

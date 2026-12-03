/**
 * API client for invitation endpoints.
 *
 * Uses Firestore directly instead of HTTP endpoints.
 * Returns model instances through {@link ModelFactory}.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';
import { auth } from '../core/firebase.js';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    writeBatch,
    updateDoc
} from 'firebase/firestore';

export class InvitationApi extends BaseApi {
    /**
     * List pending invitations for the current user.
     * @returns {Promise<Array>} Array of Invitation instances.
     */
    async list() {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const snap = await getDocs(query(
                collection(this.firestore, 'invitations'),
                where('to', '==', user.uid),
                where('status', '==', 'pending'),
                orderBy('createdAt', 'desc')
            ));

            const invitations = [];
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                invitations.push(ModelFactory.invitation({
                    id: docSnap.id,
                    ...data
                }));
            }
            return invitations;
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Accept a pending invitation.
     * One batch: invitation status, huddle members and pendingInvites, system message.
     * @param {string} id - Invitation ID.
     * @returns {Promise<import('../models/Huddle.js').Huddle>} The huddle the user joined.
     */
    async accept(id) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            // Get invitation
            const invDoc = await getDoc(doc(this.firestore, 'invitations', id));
            if (!invDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Invitation not found' });
            }
            const invData = invDoc.data();

            // Get huddle
            const huddleDoc = await getDoc(doc(this.firestore, 'huddles', invData.huddle));
            if (!huddleDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Huddle not found' });
            }
            const huddleData = huddleDoc.data();

            const batch = writeBatch(this.firestore);

            // Update invitation status
            batch.update(doc(this.firestore, 'invitations', id), { status: 'accepted' });

            // Add to huddle members, remove from pendingInvites
            const newMembers = [...(huddleData.members || []), user.uid];
            const newPending = (huddleData.pendingInvites || []).filter(m => m !== user.uid);
            batch.update(doc(this.firestore, 'huddles', invData.huddle), {
                members: newMembers,
                pendingInvites: newPending
            });

            // Add system message
            const userName = await BaseApi.getProfileName(user.uid);
            batch.set(doc(this.firestore, `huddles/${invData.huddle}/messages`), {
                type: 'system',
                sender: null,
                text: `${userName} joined the huddle.`,
                sentAt: new Date().toISOString()
            });

            await batch.commit();

            // Reload huddle with member names
            const updatedHuddleDoc = await getDoc(doc(this.firestore, 'huddles', invData.huddle));
            const updatedData = updatedHuddleDoc.data();
            const members = updatedData.members || [];
            const owner = updatedData.owner;
            const participants = members.filter(m => m !== owner);
            const memberNames = {};
            for (const uid of members) {
                memberNames[uid] = await BaseApi.getProfileName(uid);
            }

            return ModelFactory.huddle({
                id: invData.huddle,
                name: updatedData.name,
                description: updatedData.description || '',
                location: updatedData.location || 'Virtual',
                status: updatedData.status || 'Planning',
                code: updatedData.code,
                owner,
                participants,
                pendingInvites: updatedData.pendingInvites || [],
                selectedDates: updatedData.selectedDates || [],
                messages: [],
                startDate: updatedData.startDate || null,
                endDate: updatedData.endDate || null,
                memberNames,
                createdAt: updatedData.createdAt,
                geo: updatedData.geo || null
            });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Decline a pending invitation.
     * @param {string} id - Invitation ID.
     * @returns {Promise<void>}
     */
    async decline(id) {
        try {
            await updateDoc(doc(this.firestore, 'invitations', id), {
                status: 'declined'
            });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }
}

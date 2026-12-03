/**
 * API client for user profile and friend management.
 *
 * Uses Firestore directly instead of HTTP endpoints.
 * Returns {@link User} instances through {@link ModelFactory}.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';
import { auth } from '../core/firebase.js';
import {
    doc,
    getDoc,
    setDoc,
    deleteDoc,
    writeBatch,
    collection,
    getDocs,
    query,
    where
} from 'firebase/firestore';
import {
    reauthenticateWithCredential,
    updatePassword,
    EmailAuthProvider,
    deleteUser
} from 'firebase/auth';

/**
 * Build a deterministic friendship document ID from two UIDs.
 * @param {string} uidA
 * @param {string} uidB
 * @returns {string}
 */
function friendshipId(uidA, uidB) {
    return [uidA, uidB].sort().join('_');
}

/**
 * Load the current user's full data with friendships.
 * @returns {Promise<object>}
 */
async function loadCurrentUser() {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');

    const userDoc = await getDoc(doc(this.firestore, 'users', user.uid));
    if (!userDoc.exists()) throw BaseApi.toApiError({ code: 'not-found', message: 'User not found' });

    const data = userDoc.data();

    // Load friendships
    const friendshipsSnap = await getDocs(query(
        collection(this.firestore, 'friendships'),
        where('users', 'array-contains', user.uid)
    ));

    const friends = [];
    friendshipsSnap.forEach(docSnap => {
        const friendshipData = docSnap.data();
        const otherUid = friendshipData.users.find(u => u !== user.uid);
        if (otherUid) {
            friends.push({ id: otherUid, username: '' });
        }
    });

    // Look up friend names
    for (const friend of friends) {
        const profileDoc = await getDoc(doc(this.firestore, 'profiles', friend.id));
        if (profileDoc.exists()) {
            friend.username = profileDoc.data().username || '';
        }
    }

    data.friends = friends;
    return { id: user.uid, ...data };
}

export class UserApi extends BaseApi {
    /**
     * Get a public user profile by ID.
     * @param {string} id - User ID.
     * @returns {Promise<{id: string, username: string}>} The public user object.
     */
    async get(id) {
        try {
            const snap = await getDoc(doc(this.firestore, 'profiles', id));
            if (!snap.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'User not found' });
            }
            return { id, ...snap.data() };
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Update the current user's profile.
     * Writes users and profiles in a batch.
     * @param {object} changes - The fields to update (username, settings).
     * @returns {Promise<User>} The updated user.
     */
    async updateProfile(changes) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const uid = user.uid;

            // Read current user data
            const userDoc = await getDoc(doc(this.firestore, 'users', uid));
            if (!userDoc.exists()) throw BaseApi.toApiError({ code: 'not-found', message: 'User not found' });
            const currentData = userDoc.data();

            // Build updated data
            const updatedData = { ...currentData };
            if (changes.username !== undefined) updatedData.username = changes.username;
            if (changes.settings !== undefined) {
                updatedData.settings = { ...currentData.settings, ...changes.settings };
            }

            // Write users and profiles in a batch
            const batch = writeBatch(this.firestore);
            batch.set(doc(this.firestore, 'users', uid), updatedData);
            batch.set(doc(this.firestore, 'profiles', uid), { username: updatedData.username });
            await batch.commit();

            // Load friendships
            const friendshipsSnap = await getDocs(query(
                collection(this.firestore, 'friendships'),
                where('users', 'array-contains', uid)
            ));

            const friends = [];
            friendshipsSnap.forEach(docSnap => {
                const friendshipData = docSnap.data();
                const otherUid = friendshipData.users.find(u => u !== uid);
                if (otherUid) {
                    friends.push({ id: otherUid, username: '' });
                }
            });

            for (const friend of friends) {
                const profileDoc = await getDoc(doc(this.firestore, 'profiles', friend.id));
                if (profileDoc.exists()) {
                    friend.username = profileDoc.data().username || '';
                }
            }

            updatedData.friends = friends;
            return ModelFactory.user({ id: uid, ...updatedData });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Change the current user's password.
     * Reauthenticates with current password first.
     * @param {string} currentPassword - The current password for verification.
     * @param {string} newPassword - The new password (8–72 characters).
     * @returns {Promise<void>}
     */
    async changePassword(currentPassword, newPassword) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            // Reauthenticate
            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, credential);

            // Update password
            await updatePassword(user, newPassword);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Delete the current user's account and all related data.
     * Client-side safe-to-retry order: owned huddles, memberships, invitations,
     * friendships, schedule, friend code, profile, users document, Auth account last.
     * @returns {Promise<void>}
     */
    async deleteAccount() {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const uid = user.uid;

            // 1. Delete owned huddles
            const ownedHuddles = await getDocs(query(
                collection(this.firestore, 'huddles'),
                where('owner', '==', uid)
            ));
            const batch = writeBatch(this.firestore);
            ownedHuddles.forEach(huddleDoc => {
                const huddleId = huddleDoc.id;
                batch.delete(doc(this.firestore, 'huddles', huddleId));
                batch.delete(doc(this.firestore, 'huddleCodes', huddleDoc.data().code || ''));
                // Delete invitations for this huddle
                const invRef = doc(this.firestore, 'invitations', `${huddleId}_${uid}`);
                batch.delete(invRef);
            });
            await batch.commit();

            // 2. Remove from non-owned huddles
            const memberHuddles = await getDocs(query(
                collection(this.firestore, 'huddles'),
                where('members', 'array-contains', uid)
            ));
            const batch2 = writeBatch(this.firestore);
            memberHuddles.forEach(huddleDoc => {
                const huddleData = huddleDoc.data();
                if (huddleData.owner !== uid) {
                    const newMembers = huddleData.members.filter(m => m !== uid);
                    const newPending = (huddleData.pendingInvites || []).filter(m => m !== uid);
                    batch2.set(doc(this.firestore, 'huddles', huddleDoc.id), {
                        ...huddleData,
                        members: newMembers,
                        pendingInvites: newPending
                    });
                }
            });
            await batch2.commit();

            // 3. Delete invitations
            const invitations = await getDocs(query(
                collection(this.firestore, 'invitations'),
                where('from', '==', uid)
            ));
            const batch3 = writeBatch(this.firestore);
            invitations.forEach(invDoc => batch3.delete(doc(this.firestore, 'invitations', invDoc.id)));
            await batch3.commit();

            // 4. Delete friendships
            const friendships = await getDocs(query(
                collection(this.firestore, 'friendships'),
                where('users', 'array-contains', uid)
            ));
            const batch4 = writeBatch(this.firestore);
            friendships.forEach(fDoc => batch4.delete(doc(this.firestore, 'friendships', fDoc.id)));
            await batch4.commit();

            // 5. Delete schedule
            await deleteDoc(doc(this.firestore, 'schedules', uid));

            // 6. Delete friend code
            const userDoc = await getDoc(doc(this.firestore, 'users', uid));
            if (userDoc.exists() && userDoc.data().friendCode) {
                await deleteDoc(doc(this.firestore, 'friendCodes', userDoc.data().friendCode));
            }

            // 7. Delete profile
            await deleteDoc(doc(this.firestore, 'profiles', uid));

            // 8. Delete users document
            await deleteDoc(doc(this.firestore, 'users', uid));

            // 9. Delete Auth account
            await deleteUser(user);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Add a friend by their friend code.
     * Goes through friendCodes and friendships.
     * @param {string} code - The friend's code.
     * @returns {Promise<User>} The updated user with the new friend.
     */
    async addFriend(code) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const uid = user.uid;

            // Look up the friend code
            const codeDoc = await getDoc(doc(this.firestore, 'friendCodes', code.toUpperCase()));
            if (!codeDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'Friend code not found' });
            }

            const friendUid = codeDoc.data().uid;
            if (friendUid === uid) {
                throw BaseApi.toApiError({ code: 'invalid-argument', message: 'Cannot add yourself as a friend' });
            }

            // Create friendship document
            const fid = friendshipId(uid, friendUid);
            const batch = writeBatch(this.firestore);
            batch.set(doc(this.firestore, 'friendships', fid), {
                users: [uid, friendUid],
                createdAt: new Date().toISOString()
            });
            await batch.commit();

            // Reload current user
            const data = await loadCurrentUser.call(this);
            return ModelFactory.user(data);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Remove a friend by user ID.
     * Deletes the friendship document.
     * @param {string} userId - The friend's user ID.
     * @returns {Promise<User>} The updated user.
     */
    async removeFriend(userId) {
        try {
            const user = auth.currentUser;
            if (!user) throw BaseApi.toApiError({ code: 'unauthenticated', message: 'Not authenticated' });

            const uid = user.uid;
            const fid = friendshipId(uid, userId);

            await deleteDoc(doc(this.firestore, 'friendships', fid));

            // Reload current user
            const data = await loadCurrentUser.call(this);
            return ModelFactory.user(data);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }
}

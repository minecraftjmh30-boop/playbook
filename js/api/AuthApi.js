/**
 * API client for Firebase Authentication.
 *
 * Uses Firebase Auth SDK directly instead of HTTP endpoints.
 * Returns {@link User} instances through {@link ModelFactory}.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';
import { auth } from '../core/firebase.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from 'firebase/auth';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where,
    writeBatch
} from 'firebase/firestore';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_LENGTH = 6;

/**
 * Generate a random friend code.
 * @returns {string}
 */
function generateFriendCode() {
    let code = '';
    for (let i = 0; i < FRIEND_CODE_LENGTH; i++) {
        code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    return code;
}

export class AuthApi extends BaseApi {
    /**
     * Create a new account.
     * Creates the Auth user, then writes users, profiles, and friendCodes in one batch.
     * @param {string} username - Desired display name (3–24 characters).
     * @param {string} email - Email address.
     * @param {string} password - Password (8–72 characters).
     * @returns {Promise<User>} The created user.
     */
    async signup(username, email, password) {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const uid = userCredential.user.uid;

            // Write users, profiles, and friendCodes in a batch
            const batch = writeBatch(this.firestore);
            const now = new Date().toISOString();
            const friendCode = generateFriendCode();

            const userData = {
                username,
                email,
                role: 'user',
                disabled: false,
                friendCode,
                settings: { theme: 'auto', useLocation: true },
                createdAt: now
            };

            batch.set(doc(this.firestore, 'users', uid), userData);
            batch.set(doc(this.firestore, 'profiles', uid), { username });
            batch.set(doc(this.firestore, 'friendCodes', friendCode), { uid });

            await batch.commit();

            // Return User model
            return ModelFactory.user({
                id: uid,
                ...userData
            });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Log in with email and password.
     * @param {string} email
     * @param {string} password
     * @returns {Promise<User>} The authenticated user.
     */
    async login(email, password) {
        try {
            await signInWithEmailAndPassword(auth, email, password);

            // Load user data from Firestore
            const user = auth.currentUser;
            if (!user) {
                throw new Error('Login failed: no user');
            }

            const userDoc = await getDoc(doc(this.firestore, 'users', user.uid));
            if (!userDoc.exists()) {
                throw BaseApi.toApiError({ code: 'not-found', message: 'User document not found' });
            }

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
            return ModelFactory.user({
                id: user.uid,
                ...data
            });
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Log out.
     * @returns {Promise<void>}
     */
    async logout() {
        try {
            await signOut(auth);
        } catch (err) {
            throw BaseApi.toApiError(err);
        }
    }

    /**
     * Fetch the current authenticated user.
     * Waits for the first auth state, then loads users/{uid} and friendships.
     * Signs out disabled accounts and recreates missing documents if signup was interrupted.
     * @returns {Promise<User|null>} The current user or `null`.
     */
    async me() {
        return new Promise((resolve, reject) => {
            const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
                unsubscribe();

                if (!firebaseUser) {
                    resolve(null);
                    return;
                }

                try {
                    const uid = firebaseUser.uid;

                    // Load user document
                    let userDoc = await getDoc(doc(this.firestore, 'users', uid));

                    if (!userDoc.exists()) {
                        // Signup may have been interrupted — recreate documents
                        const friendCode = generateFriendCode();
                        const now = new Date().toISOString();
                        const userData = {
                            username: 'User',
                            email: firebaseUser.email || '',
                            role: 'user',
                            disabled: false,
                            friendCode,
                            settings: { theme: 'auto', useLocation: true },
                            createdAt: now
                        };

                        const batch = writeBatch(this.firestore);
                        batch.set(doc(this.firestore, 'users', uid), userData);
                        batch.set(doc(this.firestore, 'profiles', uid), { username: 'User' });
                        batch.set(doc(this.firestore, 'friendCodes', friendCode), { uid });
                        await batch.commit();
                        userDoc = await getDoc(doc(this.firestore, 'users', uid));
                    }

                    const data = userDoc.data();

                    // Sign out disabled accounts
                    if (data.disabled) {
                        await signOut(auth);
                        resolve(null);
                        return;
                    }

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

                    // Look up friend names
                    for (const friend of friends) {
                        const profileDoc = await getDoc(doc(this.firestore, 'profiles', friend.id));
                        if (profileDoc.exists()) {
                            friend.username = profileDoc.data().username || '';
                        }
                    }

                    data.friends = friends;
                    resolve(ModelFactory.user({
                        id: uid,
                        ...data
                    }));
                } catch (err) {
                    if (err.code === 'unauthenticated') {
                        resolve(null);
                    } else {
                        reject(BaseApi.toApiError(err, { skipAuthRedirect: true }));
                    }
                }
            });
        });
    }
}

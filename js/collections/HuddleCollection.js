/**
 * Collection of Huddle models providing lookup, filtering and join operations.
 */
import { Collection } from './Collection.js';
import { Huddle } from '../models/Huddle.js';

export class HuddleCollection extends Collection {
    /**
     * @param {Array<Huddle|object>} [items=[]]
     */
    constructor(items = []) {
        super(items, Huddle);
    }

    /**
     * Find a huddle by its string ID.
     * @param {string} id
     * @returns {Huddle|undefined}
     */
    findById(id) {
        return this.find(h => String(h.id) === String(id));
    }

    /**
     * Find a huddle by its join code.
     * @param {string} code
     * @returns {Huddle|undefined}
     */
    findByCode(code) {
        return this.find(h => h.code === code);
    }

    /**
     * Return huddles where the user is a member (owner or participant).
     * @param {string} userId
     * @returns {Huddle[]}
     */
    forMember(userId) {
        return this.filter(h => h.isMember(userId));
    }

    /**
     * Return huddles owned by the user.
     * @param {string} userId
     * @returns {Huddle[]}
     */
    ownedBy(userId) {
        return this.filter(h => h.isOwner(userId));
    }

    /**
     * Remove a huddle by its ID.
     * @param {string} id
     */
    removeById(id) {
        this.remove(h => String(h.id) === String(id));
    }

    /**
     * Replace by ID or add if not present.
     * @param {Huddle} huddle
     */
    upsert(huddle) {
        const existing = this.findById(huddle.id);
        if (existing) {
            const i = this.items.indexOf(existing);
            this.items[i] = huddle;
        } else {
            this.items.push(huddle);
        }
    }

    /**
     * Replace the entire collection with the given huddles.
     * @param {Huddle[]} huddles
     */
    setAll(huddles) {
        this.items = [...huddles];
    }

    /**
     * Join a huddle by code. Replaces the duplicated join-by-code logic in pages.
     * @param {string} code
     * @param {string} userId
     * @returns {{huddle: Huddle|null, joined: boolean}}
     */
    joinByCode(code, userId) {
        const huddle = this.findByCode(code);
        return { huddle: huddle ?? null, joined: huddle ? huddle.addParticipant(userId) : false };
    }
}

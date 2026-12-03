/**
 * Collection of messages for a huddle.
 * Extends a simple array with factory methods for ChatMessage and SystemMessage.
 */
import { ChatMessage } from '../models/messages/ChatMessage.js';
import { SystemMessage } from '../models/messages/SystemMessage.js';
import { ModelFactory } from '../models/ModelFactory.js';

export class MessageCollection {
    /**
     * @param {Array<object>} [items=[]] - Plain message objects to hydrate.
     */
    constructor(items = []) {
        this.items = [];
        items.forEach(item => this._addRaw(item));
    }

    /**
     * Smart factory: chooses subclass based on data.system flag (internal, no factory delegation).
     * @param {object} data
     * @returns {ChatMessage|SystemMessage}
     * @private
     */
    _addRaw(data) {
        const msg = data.system || data.type === 'system' ? new SystemMessage(data) : new ChatMessage(data);
        this.items.push(msg);
        return msg;
    }

    /**
     * Add a message, delegating subclass choice to the factory.
     * @param {object} data
     * @returns {ChatMessage|SystemMessage}
     */
    add(data) {
        const msg = ModelFactory.message(data);
        this.items.push(msg);
        return msg;
    }

    /**
     * Add a chat message from a user.
     * @param {string} user - User ID.
     * @param {string} text - Message text.
     * @returns {ChatMessage} The created message.
     */
    addChat(user, text) {
        return this.add({ user, text });
    }

    /**
     * Add a system message (join, leave, invite, etc.).
     * @param {string} text - Message text.
     * @returns {SystemMessage} The created message.
     */
    addSystem(text) {
        return this.add({ text, system: true });
    }

    /**
     * Replace the entire collection with the given messages.
     * @param {Array<object>} messages - Message instances or plain objects.
     */
    setAll(messages) {
        this.items = [];
        messages.forEach(item => this._addRaw(item));
    }

    /**
     * Append messages, skipping those whose ID already exists.
     * @param {Array<object>} messages
     */
    append(messages) {
        const existingIds = new Set(this.items.map(m => m.id).filter(id => id != null));
        for (const item of messages) {
            if (item.id == null || !existingIds.has(item.id)) {
                this._addRaw(item);
                if (item.id != null) existingIds.add(item.id);
            }
        }
    }

    /**
     * Remove a message by its ID.
     * @param {string} id
     * @returns {boolean} True if found and removed.
     */
    removeById(id) {
        const index = this.items.findIndex(m => m.id === id);
        if (index !== -1) {
            this.items.splice(index, 1);
            return true;
        }
        return false;
    }

    /**
     * Remove a message at a specific index.
     * @param {number} index - Zero-based index.
     */
    removeAt(index) {
        if (index >= 0 && index < this.items.length) {
            this.items.splice(index, 1);
        }
    }

    /**
     * The latest sentAt timestamp among all messages.
     * @returns {string|null}
     */
    get latestSentAt() {
        let latest = null;
        for (const m of this.items) {
            if (m.sentAt && (!latest || m.sentAt > latest)) {
                latest = m.sentAt;
            }
        }
        return latest;
    }

    /**
     * Number of messages in the collection.
     * @returns {number}
     */
    get size() { return this.items.length; }

    /** Allows `for...of` and `v-for` over the collection. */
    [Symbol.iterator]() { return this.items[Symbol.iterator](); }
}

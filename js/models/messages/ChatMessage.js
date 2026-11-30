/**
 * A message written by a user in the huddle chat.
 * Extends Message with user-specific behavior.
 */
import { Message } from './Message.js';

export class ChatMessage extends Message {
    /**
     * Create a chat message.
     * @param {{user?: string, sender?: string, userName?: string, text: string, id?: string, sentAt?: string}} data - Message data.
     */
    constructor({ user = null, sender = null, userName = null, ...rest } = {}) {
        super(rest);
        this.user = user ?? sender ?? 'Anonymous';
        this.userName = userName;
    }

    /**
     * Check if this message was written by a specific user.
     * `user` is the sender **ID**, so this works with string IDs.
     * @param {string} userId - The user ID to check against.
     * @returns {boolean} True if the message is from the user.
     */
    isFrom(userId) { return this.user === userId; }

    /**
     * Check if a user can delete this message.
     * The author or the huddle owner can delete.
     * @param {string} userId - The user attempting to delete.
     * @param {string} ownerId - The huddle owner ID.
     * @returns {boolean} True if the user can delete the message.
     */
    canBeDeletedBy(userId, ownerId) { return this.isFrom(userId) || userId === ownerId; }
}

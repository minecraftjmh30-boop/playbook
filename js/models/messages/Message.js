/**
 * Base chat message.
 * @abstract
 */
export class Message {
    /**
     * @param {{id?: string, text: string, time?: string, sentAt?: string}} data
     */
    constructor({ id = null, text = '', time = null, sentAt = null } = {}) {
        this.id = id;
        this.text = text;
        this._time = time;
        this.sentAt = sentAt;
    }

    /**
     * Return the display time: explicit time if provided, otherwise formatted from sentAt.
     * @returns {string}
     */
    get time() {
        if (this._time) return this._time;
        if (this.sentAt) {
            const sentAt = typeof this.sentAt.toDate === 'function' ? this.sentAt.toDate() : this.sentAt;
            return new Date(sentAt).toLocaleTimeString();
        }
        return new Date().toLocaleTimeString();
    }

    /** @returns {boolean} Whether a given user may delete this message. */
    canBeDeletedBy(_userId, _ownerId) { return false; }

    /** @returns {boolean} */
    get isSystem() { return false; }
}

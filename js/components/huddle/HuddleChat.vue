<template>
    <div class="card">
        <div class="card-header d-flex justify-content-between align-items-center">
            <span>Group Chat</span>
            <button class="btn btn-sm btn-outline-secondary" type="button" @click="$emit('refresh-messages')" :disabled="loading">
                <i class="bi bi-arrow-clockwise me-1" aria-hidden="true"></i>Refresh
            </button>
        </div>
        <div class="card-body messages">
            <div v-if="loading" class="text-muted text-center py-4">
                Loading messages...
            </div>
            <div v-else-if="messages.length === 0" class="text-muted text-center py-4">
                No messages yet. Start the conversation!
            </div>
            <TransitionGroup v-else name="slide-up" tag="div">
                <div v-for="msg in messages" :key="msg.id" class="mb-2">
                    <div v-if="msg.time !== getMessageBefore(msg)?.time" class="text-muted small mb-1">{{ msg.time }}</div>
                    <div :class="{'text-muted fst-italic': msg.isSystem}">
                        <span v-if="!msg.isSystem">
                            <strong class="me-1">{{ displayUser(msg) }}:</strong> {{ msg.text }}
                        </span>
                        <span v-else>{{ msg.text }}</span>
                        <button v-if="canDeleteMessage(msg)" class="btn btn-sm btn-outline-danger ms-2" type="button" @click="deleteMessage(msg.id)" aria-label="Delete message">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            </TransitionGroup>
        </div>
        <div class="card-footer">
            <div class="d-grid d-sm-flex gap-2">
                <label class="visually-hidden" :for="messageInputId">Message</label>
                <input :id="messageInputId" type="text" class="form-control flex-grow-1" :placeholder="canPost ? 'Type a message...' : 'You cannot post messages'" v-model="newMessage" @keyup.enter="handleSend" :disabled="!canPost || sending">
                <button class="btn btn-primary" type="button" @click="handleSend" :disabled="!canPost || sending || !newMessage.trim()">
                    <span v-if="sending" class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                    {{ sending ? 'Sending...' : 'Send' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script>
let nextHuddleChatId = 0;

/**
 * Displays the huddle chat messages and input.
 * Uses message IDs for keys and emits ID-based events for delete.
 */
export default {
    name: 'HuddleChat',

    props: {
        /** Array of message instances (ChatMessage or SystemMessage). */
        messages: {
            type: Array,
            default: () => []
        },
        /** Current user ID. */
        currentUser: {
            type: String,
            default: ''
        },
        /** Map of member IDs to display names. */
        memberNames: {
            type: Object,
            default: () => ({})
        },
        /** Huddle owner user ID. */
        ownerId: {
            type: String,
            default: null
        },
        /** Whether messages are still loading from the API. */
        loading: {
            type: Boolean,
            default: false
        },
        /** Whether a send request is currently in flight. */
        sending: {
            type: Boolean,
            default: false
        },
        /** Whether the current user can post messages. */
        canPost: {
            type: Boolean,
            default: true
        }
    },

    emits: ['send-message', 'delete-message', 'refresh-messages'],

    data() {
        return {
            messageInputId: `huddle-chat-message-${nextHuddleChatId++}`,
            newMessage: ''
        };
    },

    methods: {
        /**
         * Get the message before a given message in the list.
         * @param {object} msg
         * @returns {object|undefined}
         */
        getMessageBefore(msg) {
            const index = this.messages.indexOf(msg);
            return index > 0 ? this.messages[index - 1] : undefined;
        },

        /**
         * Return the display name for a message's sender.
         * @param {object} msg
         * @returns {string}
         */
        displayUser(msg) {
            if (msg.user === this.currentUser) return 'Me';
            return msg.userName || this.memberNames[msg.user] || msg.user;
        },

        /**
         * Handle sending a new message.
         */
        handleSend() {
            const text = this.newMessage.trim();
            if (text && this.canPost && !this.sending) {
                this.$emit('send-message', text);
                this.newMessage = '';
            }
        },

        /**
         * Check if the current user can delete a message.
         * @param {object} msg
         * @returns {boolean}
         */
        canDeleteMessage(msg) {
            if (msg.isSystem) return false;
            if (this.currentUser === this.ownerId) return true;
            return msg.user === this.currentUser;
        },

        /**
         * Emit delete event with the message ID.
         * @param {string} messageId
         */
        deleteMessage(messageId) {
            this.$emit('delete-message', messageId);
        }
    }
};
</script>

<style scoped>
.messages {
    height: 350px;
    overflow-y: auto;
}
</style>
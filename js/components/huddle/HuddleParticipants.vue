<template>
    <div class="card mb-4">
        <div class="card-header d-flex justify-content-between align-items-center">
            <span>Participants</span>
            <span v-if="participantCount" class="badge bg-secondary">{{ participantCount }}</span>
        </div>
        <ul class="list-group list-group-flush">
            <ParticipantItem v-for="p in participants" :key="p.id" :participant="p" :owner-id="ownerId" :current-user="currentUser" :is-pending="isPending(p.id)" @remove-participant="$emit('remove-participant', $event)"></ParticipantItem>
        </ul>
        <div v-if="participants.length === 0" class="card-body text-muted text-center">No participants yet.</div>
    </div>
</template>

<script>
import ParticipantItem from './ParticipantItem.vue';

/**
 * Displays the huddle participants list with count badge.
 * Accepts the participantList array from the Huddle model directly.
 */
export default {
    name: 'HuddleParticipants',

    components: {
        ParticipantItem
    },

    props: {
        /** Array of {id, name} objects from huddle.participantList. */
        participants: {
            type: Array,
            default: () => []
        },
        /** Huddle owner user ID. */
        ownerId: {
            type: String,
            default: null
        },
        /** Current user ID. */
        currentUser: {
            type: String,
            default: null
        },
        /** Array of pending invitee user IDs. */
        pendingIds: {
            type: Array,
            default: () => []
        }
    },

    emits: ['remove-participant'],

    computed: {
        /**
         * Count of participants for the header badge.
         * @returns {string}
         */
        participantCount() {
            const count = this.participants.length;
            if (count === 0) return '';
            // Show "3 of 4 have joined" style if there are pending invites
            const total = count + this.pendingIds.filter(id =>
                !this.participants.some(p => p.id === id)
            ).length;
            if (total > count) {
                return `${count} of ${total} have joined`;
            }
            return String(count);
        }
    },

    methods: {
        /**
         * Check if a participant ID is a pending invitee.
         * @param {string} id
         * @returns {boolean}
         */
        isPending(id) {
            return this.pendingIds.includes(id);
        }
    }
};
</script>
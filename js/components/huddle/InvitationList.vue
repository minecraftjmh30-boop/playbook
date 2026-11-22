<template>
    <div class="card mb-4">
        <div class="card-header">Invitations</div>
        <ul class="list-group list-group-flush">
            <li v-for="inv in invitations" :key="inv.id" class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>{{ inv.huddleName }}</strong>
                    <p class="mb-0 small text-muted">Invited by {{ inv.invitedBy }}</p>
                </div>
                <div>
                    <button 
                        class="btn btn-success btn-sm me-1" 
                        :disabled="busyId === inv.id"
                        @click="accept(inv)"
                    >
                        <span v-if="busyId === inv.id" class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                        Accept
                    </button>
                    <button 
                        class="btn btn-secondary btn-sm" 
                        :disabled="busyId === inv.id"
                        @click="decline(inv)"
                    >
                        Decline
                    </button>
                </div>
            </li>
        </ul>
    </div>
</template>

<script>
export default {
    name: 'InvitationList',

    /**
     * Displays a list of pending huddle invitations with accept and decline buttons.
     * The `busyId` prop disables buttons while an action is in progress.
     */

    props: {
        /** Array of Invitation instances. */
        invitations: {
            type: Array,
            default: () => []
        },
        /** Invitation ID currently being processed (accepting/declining). */
        busyId: {
            type: String,
            default: null
        }
    },

    emits: ['accept', 'decline'],

    methods: {
        /**
         * Emit accept event for an invitation.
         * @param {object} inv - The invitation to accept.
         */
        accept(inv) {
            this.$emit('accept', inv.id);
        },

        /**
         * Emit decline event for an invitation.
         * @param {object} inv - The invitation to decline.
         */
        decline(inv) {
            this.$emit('decline', inv.id);
        }
    }
};
</script>

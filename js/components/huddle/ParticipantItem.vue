<template>
    <li class="list-group-item d-flex justify-content-between align-items-center">
        <span>
            {{ displayName }}
            <span v-if="participant.id === ownerId" class="badge bg-warning text-dark ms-1" title="Owner">Owner</span>
            <span v-if="isPending" class="badge bg-info ms-1" title="Pending invitation">Pending</span>
        </span>
        <button v-if="currentUser && currentUser === ownerId && participant.id !== currentUser" class="btn btn-danger btn-sm" @click="$emit('remove-participant', participant.id)">Remove</button>
    </li>
</template>

<script>
/**
 * Displays a single participant row with name, owner/pending badges,
 * and a Remove button for the huddle owner.
 */
export default {
    name: 'ParticipantItem',
    props: {
        /** Participant object with {id, name}. */
        participant: {
            type: Object,
            required: true
        },
        /** Huddle owner user ID. */
        ownerId: {
            type: String,
            default: null
        },
        /** Current user ID for display name logic. */
        currentUser: {
            type: String,
            default: null
        },
        /** Whether this participant has a pending invitation. */
        isPending: {
            type: Boolean,
            default: false
        }
    },
    emits: ['remove-participant'],
    computed: {
        /** Returns 'Me' if the participant is the current user, otherwise the name. */
        displayName() {
            if (this.currentUser && this.participant.id === this.currentUser) {
                return 'Me';
            }
            return this.participant.name;
        }
    }
};
</script>
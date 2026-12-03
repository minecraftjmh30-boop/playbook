<template>
    <div class="col-12 col-sm-6 col-lg-4">
        <div class="card mb-4">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <h5 class="card-title mb-0">{{ huddle.name }}</h5>
                    <span :class="['badge', huddle.statusBadgeClass]">{{ huddle.statusLabel }}</span>
                </div>
                <p class="card-text text-muted">{{ huddle.description }}</p>
                <div class="mb-2 small text-muted">
                    <span><i class="bi bi-geo-alt"></i> {{ huddle.location }}</span>
                    <span class="ms-2"><i class="bi bi-people"></i> {{ huddle.participants ? huddle.participants.length : 0 }}</span>
                    <span v-if="huddle.owner" class="ms-2">Owner: {{ huddle.nameOf(huddle.owner) }}</span>
                </div>
                <div class="d-flex flex-column flex-sm-row justify-content-sm-between gap-2">
                    <router-link :to="{ path: '/huddle', query: { id: huddle.id } }" class="btn btn-primary btn-sm">Go to Huddle</router-link>
                    <div class="d-flex justify-content-end gap-1">
                        <template v-if="currentUser && huddle.isOwner(currentUser)">
                            <button class="btn btn-warning btn-sm" @click="$emit('edit', huddle)">Edit</button>
                            <button class="btn btn-danger btn-sm" @click="$emit('delete', huddle.id)">Delete</button>
                        </template>
                        <button v-else-if="currentUser && huddle.isMember(currentUser)" class="btn btn-outline-danger btn-sm" @click="$emit('leave', huddle)">Leave</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.card-text {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    overflow: hidden;
}
</style>

<script>
/**
 * Displays a single huddle card with name, description, location,
 * participant count, and owner. Shows action buttons based on the
 * current user's role (owner gets Edit/Delete, member gets Leave).
 */
export default {
    name: 'HuddleCard',
    props: {
        /** The Huddle model instance to display. */
        huddle: {
            type: Object,
            required: true
        },
        /** Current user ID for permission checks. */
        currentUser: {
            type: String,
            default: null
        }
    },
    emits: ['edit', 'delete', 'leave']
};
</script>
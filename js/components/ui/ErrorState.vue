<template>
    <div class="text-center py-4">
        <h5 class="text-danger mb-2">{{ title }}</h5>
        <p class="text-muted mb-3">{{ message }}</p>
        <button class="btn btn-outline-primary" @click="$emit('retry')">
            <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
    </div>
</template>

<script>
export default {
    name: 'ErrorState',

    /**
     * Displays an error message with a retry button.
     * Used in the standard view block when a resource fails to load.
     */

    props: {
        /** Short error heading. */
        title: {
            type: String,
            default: 'Something went wrong'
        },
        /** Detailed error message. */
        message: {
            type: String,
            default: 'Please check your connection and try again.'
        }
    },

    emits: ['retry']
};
</script>

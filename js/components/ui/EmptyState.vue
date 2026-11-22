<template>
    <div class="text-center py-4">
        <i :class="icon" class="mb-3" style="font-size: 2.5rem; color: var(--bs-secondary-color)"></i>
        <h5>{{ title }}</h5>
        <p class="text-muted mb-3">{{ message }}</p>
        <slot></slot>
    </div>
</template>

<script>
export default {
    name: 'EmptyState',

    /**
     * Displays a friendly empty-state message with an optional action button.
     * Used in the standard view block when a resource has no items.
     */

    props: {
        /** Bootstrap Icons class, e.g. "bi bi-collection". */
        icon: {
            type: String,
            default: 'bi bi-inbox'
        },
        /** Short heading. */
        title: {
            type: String,
            default: 'Nothing here yet'
        },
        /** Descriptive message. */
        message: {
            type: String,
            default: ''
        }
    }
};
</script>

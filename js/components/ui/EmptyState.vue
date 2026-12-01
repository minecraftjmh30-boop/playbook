<template>
    <div class="text-center py-4">
        <i :class="icon" class="fs-1 text-secondary mb-3" aria-hidden="true"></i>
        <h5>{{ title }}</h5>
        <p class="text-muted mb-3">{{ message }}</p>
        <div class="d-grid d-sm-flex justify-content-center">
            <slot></slot>
        </div>
    </div>
</template>

<script>
/**
 * Displays a friendly empty-state message with an icon, title, message,
 * and optional action button via default slot.
 */
export default {
    name: 'EmptyState',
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

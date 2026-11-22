<template>
    <div class="card mb-4">
        <div class="card-header">
            <SkeletonBlock width="30%" height="1.1rem" shape="text" />
        </div>
        <ul class="list-group list-group-flush">
            <li v-for="i in rows" :key="i" class="list-group-item d-flex justify-content-between align-items-center">
                <SkeletonBlock width="40%" height="1rem" shape="text" />
                <SkeletonBlock width="5rem" height="1.5rem" shape="text" />
            </li>
        </ul>
    </div>
</template>

<script>
import SkeletonBlock from './SkeletonBlock.vue';

export default {
    name: 'ListSkeleton',

    /**
     * A shimmer-loading placeholder for a list card (e.g. participants).
     * The `rows` prop controls how many skeleton rows to display.
     */

    components: {
        SkeletonBlock
    },

    props: {
        /** Number of skeleton rows to display. */
        rows: {
            type: Number,
            default: 3
        }
    }
};
</script>

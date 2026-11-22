<template>
    <div class="card">
        <div class="card-header">
            <SkeletonBlock width="40%" height="1.1rem" shape="text" />
        </div>
        <div class="card-body messages p-3">
            <div v-for="i in 6" :key="i" class="mb-3">
                <!-- Alternating bubble widths for a natural chat look -->
                <div
                    class="skeleton rounded-pill mb-1"
                    :style="{ width: i % 2 === 0 ? '70%' : '55%', height: '1rem' }"
                    aria-hidden="true"
                ></div>
                <div
                    class="skeleton rounded-pill"
                    :style="{ width: i % 2 === 0 ? '40%' : '30%', height: '0.75rem' }"
                    aria-hidden="true"
                ></div>
            </div>
        </div>
        <div class="card-footer">
            <div class="input-group">
                <SkeletonBlock width="100%" height="2.1rem" shape="text" />
            </div>
        </div>
    </div>
</template>

<script>
import SkeletonBlock from './SkeletonBlock.vue';

export default {
    name: 'ChatSkeleton',

    /**
     * A shimmer-loading placeholder for the chat card.
     * Shows alternating bubble widths to mimic a real conversation.
     */

    components: {
        SkeletonBlock
    }
};
</script>

<style scoped>
.messages {
    height: 350px;
    overflow-y: hidden;
}
</style>

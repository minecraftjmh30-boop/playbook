<template>
    <div class="col-md-4">
        <div class="card mb-4">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <SkeletonBlock shape="text" width="60%" height="1.25rem" />
                    <SkeletonBlock shape="text" width="25%" height="1.25rem" />
                </div>
                <SkeletonBlock shape="text" width="100%" height="1rem" />
                <SkeletonBlock shape="text" width="80%" height="1rem" />
                <div class="mt-3 mb-2">
                    <SkeletonBlock shape="text" width="70%" height="0.875rem" />
                </div>
                <div class="d-flex justify-content-between">
                    <SkeletonBlock shape="text" width="40%" height="1.5rem" />
                    <div>
                        <SkeletonBlock shape="text" width="2.5rem" height="1.5rem" class="me-1" />
                        <SkeletonBlock shape="text" width="2.5rem" height="1.5rem" />
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import SkeletonBlock from './SkeletonBlock.vue';

export default {
    name: 'HuddleCardSkeleton',
    components: { SkeletonBlock },

    /**
     * Skeleton placeholder that matches the HuddleCard layout.
     * Prevents layout jump while data is loading from the API.
     */
};
</script>

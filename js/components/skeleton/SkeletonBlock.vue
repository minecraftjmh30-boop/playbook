<template>
    <div
        class="skeleton"
        :style="{ width, height }"
        :class="{ 'rounded-circle': shape === 'circle', 'rounded-pill': shape === 'text' }"
        aria-hidden="true"
    ></div>
</template>

<script>
export default {
    name: 'SkeletonBlock',

    /**
     * A shimmer-loading placeholder block.
     * Size is controlled by CSS length strings; shape determines the border radius style.
     */

    props: {
        /** CSS width value, e.g. "100%", "120px". */
        width: {
            type: String,
            default: '100%'
        },
        /** CSS height value, e.g. "1rem", "24px". */
        height: {
            type: String,
            default: '1rem'
        },
        /** Shape style: 'rect' (default rounded), 'text' (pill-shaped), or 'circle'. */
        shape: {
            type: String,
            default: 'rect',
            validator: (value) => ['rect', 'text', 'circle'].includes(value)
        }
    }
};
</script>

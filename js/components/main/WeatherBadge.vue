<template>
    <div v-if="loading" class="d-flex align-items-center gap-2" role="status" aria-label="Loading weather">
        <SkeletonBlock width="2rem" height="2rem" shape="circle"></SkeletonBlock>
        <SkeletonBlock width="5rem" height="2rem"></SkeletonBlock>
    </div>
    <div v-else-if="weather" class="d-flex align-items-center gap-2" :class="`text-${tone}`">
        <i :class="weather.icon" aria-hidden="true"></i>
        <div>
            <div class="fs-5">{{ weather.temperatureLabel }}</div>
            <div>{{ weather.label }}</div>
        </div>
    </div>
</template>

<script>
import SkeletonBlock from '../skeleton/SkeletonBlock.vue';

/**
 * Compact current-weather summary for the Home Hero.
 */
export default {
    name: 'WeatherBadge',
    components: { SkeletonBlock },
    props: {
        weather: { type: Object, default: null },
        loading: { type: Boolean, default: false },
        tone: {
            type: String,
            default: 'light',
            validator: value => ['light', 'dark'].includes(value)
        }
    }
};
</script>
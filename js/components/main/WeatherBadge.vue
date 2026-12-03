<template>
    <div v-if="loading" class="d-flex align-items-center gap-2" role="status" aria-label="Loading weather">
        <SkeletonBlock width="2rem" height="2rem" shape="circle"></SkeletonBlock>
        <SkeletonBlock width="5rem" height="2rem"></SkeletonBlock>
    </div>
    <div v-else-if="weather" class="d-flex align-items-center gap-2" :class="`text-${tone}`">
        <i :class="weather.icon" aria-hidden="true"></i>
        <div>
            <button type="button" class="btn btn-link p-0 fs-5 lh-1 text-reset" :aria-label="`Current temperature ${temperatureLabel}. Switch temperature units`" :aria-pressed="isFahrenheit" @click="toggleTemperatureUnit">{{ temperatureLabel }}</button>
            <div>{{ weather.label }}</div>
        </div>
    </div>
</template>

<script>
import SkeletonBlock from '../skeleton/SkeletonBlock.vue';
import { isFahrenheitLocale } from '../../models/Weather.js';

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
    },
    data() {
        return { isFahrenheit: isFahrenheitLocale() };
    },
    computed: {
        temperatureLabel() {
            return this.isFahrenheit ? this.weather.fahrenheitTemperatureLabel : this.weather.temperatureLabel;
        }
    },
    methods: {
        toggleTemperatureUnit() {
            this.isFahrenheit = !this.isFahrenheit;
        }
    }
};
</script>
<template>
    <section id="hero" class="hero py-5 mb-4" :style="{ '--hero-start': gradient.start, '--hero-end': gradient.end }">
        <div class="container d-flex flex-column flex-md-row justify-content-md-between align-items-md-center gap-3">
            <div :class="`text-${gradient.startTone}`">
                <h1 class="display-4">{{ weekday }}, {{ month }} {{ day }}, {{ year }}</h1>
                <p class="lead mb-0">Week {{ week }} • {{ season }}</p>
            </div>
            <WeatherBadge :weather="weather" :loading="loading" :tone="gradient.endTone"></WeatherBadge>
        </div>
    </section>
</template>

<script>
import WeatherBadge from './WeatherBadge.vue';

/**
 * Hero banner that displays the current date, week number, and season.
 */
export default {
    name: 'AppHero',
    components: { WeatherBadge },
    props: {
        gradient: { type: Object, required: true },
        weather: { type: Object, default: null },
        loading: { type: Boolean, default: false }
    },
    data() {
        const now = new Date();
        const day = now.getDate();
        const month = now.toLocaleString('default', { month: 'long' });
        const year = now.getFullYear();
        const weekday = now.toLocaleString('default', { weekday: 'long' });

        // Week number
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const pastDaysOfYear = (now - startOfYear) / 86400000;
        const week = Math.ceil((pastDaysOfYear + startOfYear.getDay() + 1) / 7);

        // Season
        const monthIndex = now.getMonth();
        let season = "";
        if (monthIndex >= 2 && monthIndex <= 4) season = "Spring";
        else if (monthIndex >= 5 && monthIndex <= 7) season = "Summer";
        else if (monthIndex >= 8 && monthIndex <= 10) season = "Autumn";
        else season = "Winter";

        return { day, month, year, weekday, week, season };
    }
};

</script>
<template>
    <BaseModal :show="show" :title="title" dialog-class="modal-xl" @close="close">
        <div v-if="details.length === 0" class="text-muted text-center">
            No schedule data available for this date.
        </div>
        <figure v-else class="availability-chart mb-0">
            <div class="availability-chart__legend d-flex flex-wrap gap-3 mb-3" aria-hidden="true">
                <span><span class="availability-chart__key availability-chart__key--free"></span>Free</span>
                <span><span class="availability-chart__key availability-chart__key--busy"></span>Busy</span>
                <span><span class="availability-chart__key availability-chart__key--other"></span>Other</span>
            </div>
            <div class="availability-chart__scroll" role="region" tabindex="0" :aria-label="`Scrollable availability chart for ${title}`">
                <div class="availability-chart__canvas" :style="{ height: chartHeight }">
                    <canvas
                        ref="availabilityChart"
                        role="img"
                        :aria-label="`Availability timeline for ${title}`"
                    ></canvas>
                </div>
            </div>
            <figcaption class="visually-hidden">
                Availability from midnight through midnight. Exact participant statuses and hours are in the following table.
            </figcaption>
            <div class="table-responsive mt-3" role="region" tabindex="0" :aria-label="`${title} participant availability`">
                <table class="table align-middle mb-0">
                    <caption>{{ title }} participant availability</caption>
                    <thead>
                        <tr><th scope="col">Participant</th><th scope="col">Status</th><th scope="col">Hours</th></tr>
                    </thead>
                    <tbody>
                        <tr v-for="(detail, index) in details" :key="`${detail.participant}-${index}`">
                            <th scope="row">{{ participantName(detail) }}</th>
                            <td>{{ detail.mode || 'Undetermined' }}</td>
                            <td>{{ availabilityLabel(detail) }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </figure>
        <template #footer>
            <button type="button" class="btn btn-secondary" @click="close">Close</button>
            <button v-if="canSelectDate" type="button" class="btn btn-primary" @click="togglePlanned">
                {{ isPlanned ? 'Remove from Planned Dates' : 'Add to Planned Dates' }}
            </button>
        </template>
    </BaseModal>
</template>

<script>
import { markRaw } from 'vue';
import Chart from 'chart.js/auto';
import BaseModal from './BaseModal.vue';
import { availabilityRange } from '../../models/ScheduleOverlay.js';

/**
 * Displays participant schedule details for a specific date.
 *
 * Controlled programmatically via a ref: call `open(options)` to display the dialog.
 *
 * Usage in a parent component:
 *   <ScheduleOverlayModal ref="overlay" />
 *   this.$refs.overlay.open({ dateKey, details, selectedDates, canSelectDate, onTogglePlanned });
 */
export default {
    name: 'ScheduleOverlayModal',
    components: { BaseModal },
    data() {
        return {
            show: false,
            /** Formatted date string for the modal title. */
            title: '',
            /** Array of detail objects: { participant, mode, startTime, endTime }. */
            details: [],
            /** Array of selected date keys to check against. */
            selectedDates: [],
            /** Current date key being viewed. */
            currentDateKey: null,
            /** Whether the owner can toggle planned dates. */
            canSelectDate: false,
            /** Callback invoked when the owner toggles the date as planned. */
            onTogglePlanned: null,
            chart: null
        };
    },
    computed: {
        /** Whether the current date is already in the planned dates list. */
        isPlanned() {
            return this.currentDateKey && this.selectedDates && this.selectedDates.includes(this.currentDateKey);
        },
        chartHeight() {
            return `${Math.max(208, this.details.length * 52 + 56)}px`;
        }
    },
    emits: ['close'],
    beforeUnmount() {
        this.destroyChart();
    },
    methods: {
        participantName(detail) {
            return detail.name || detail.participant || 'Unknown participant';
        },
        formatTime(minutes) {
            const hour = Math.floor(minutes / 60) % 24;
            const minute = minutes % 60;
            return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
        },
        formatHour(minutes) {
            const hour = Math.floor(minutes / 60) % 24;
            return `${hour % 12 || 12}${hour < 12 ? 'am' : 'pm'}`;
        },
        availabilityLabel(detail) {
            if (!detail.startTime || !detail.endTime) return 'All day';
            const [start, end] = availabilityRange(detail);
            return `${this.formatTime(start)}–${this.formatTime(end)}`;
        },
        modeColor(mode) {
            const variables = {
                free: ['--bs-success', '#198754'],
                busy: ['--bs-danger', '#dc3545']
            };
            const [variable, fallback] = variables[mode] || ['--bs-secondary', '#6c757d'];
            return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || fallback;
        },
        renderChart() {
            const canvas = this.$refs.availabilityChart;
            if (!canvas || !this.details.length) return;

            this.destroyChart();
            const chartStyles = getComputedStyle(canvas);
            const textColor = chartStyles.getPropertyValue('--bs-body-color').trim() || chartStyles.color;
            const gridColor = chartStyles.getPropertyValue('--bs-border-color').trim() || chartStyles.color;
            this.chart = markRaw(new Chart(canvas, {
                type: 'bar',
                data: {
                    labels: this.details.map(detail => this.participantName(detail)),
                    datasets: [{
                        label: 'Availability',
                        data: this.details.map(detail => availabilityRange(detail)),
                        backgroundColor: this.details.map(detail => this.modeColor(detail.mode)),
                        borderRadius: 4,
                        barThickness: 22
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: context => {
                                    const detail = this.details[context.dataIndex];
                                    return `${detail.mode || 'Undetermined'} · ${this.availabilityLabel(detail)}`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            type: 'linear',
                            position: 'top',
                            min: 0,
                            max: 1440,
                            ticks: {
                                stepSize: 240,
                                autoSkip: false,
                                color: textColor,
                                font: { size: 14 },
                                padding: 8,
                                callback: value => this.formatHour(value)
                            },
                            grid: { color: gridColor }
                        },
                        y: {
                            type: 'category',
                            ticks: { color: textColor, autoSkip: false, font: { size: 14 } },
                            grid: { display: false }
                        }
                    }
                }
            }));
        },
        destroyChart() {
            if (this.chart) {
                this.chart.destroy();
                this.chart = null;
            }
        },
        /**
         * Display the schedule overlay dialog.
         * @param {object} options
         * @param {string} options.dateKey - The date key being viewed.
         * @param {string} [options.title] - Modal title (defaults to formatted date).
         * @param {Array} options.details - Array of participant detail objects.
         * @param {Array} [options.selectedDates] - Array of planned date keys.
         * @param {boolean} [options.canSelectDate] - Whether the user can toggle planned dates.
         * @param {Function} [options.onTogglePlanned] - Callback when date is toggled.
         */
        open({ dateKey, title, details, selectedDates = [], canSelectDate = false, onTogglePlanned = null } = {}) {
            this.currentDateKey = dateKey;
            this.title = title || dateKey;
            this.details = details;
            this.selectedDates = selectedDates;
            this.canSelectDate = canSelectDate;
            this.onTogglePlanned = onTogglePlanned;
            this.show = true;
            this.$nextTick(() => requestAnimationFrame(() => this.renderChart()));
        },
        close() {
            this.destroyChart();
            this.show = false;
            this.onTogglePlanned = null;
        },
        /** Toggle the current date as a planned date. */
        togglePlanned() {
            if (this.onTogglePlanned) {
                this.onTogglePlanned(this.currentDateKey);
            }
            this.close();
        }
    }
};
</script>

<style scoped>
.availability-chart__scroll {
    overflow-x: auto;
}

.availability-chart__canvas {
    min-width: 40rem;
}

.availability-chart__key {
    display: inline-block;
    width: 0.85rem;
    height: 0.85rem;
    margin-inline-end: 0.35rem;
    border-radius: 0.2rem;
    vertical-align: -0.05rem;
}

.availability-chart__key--free {
    background-color: var(--bs-success);
}

.availability-chart__key--busy {
    background-color: var(--bs-danger);
}

.availability-chart__key--other {
    background-color: var(--bs-secondary);
}
</style>

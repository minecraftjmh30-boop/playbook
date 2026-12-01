<template>
    <main class="container my-4 flex-grow-1">
        <h1 class="mb-4">My Schedule</h1>
        <!-- Loading skeleton: 7-column grid of SkeletonBlocks -->
        <Transition name="fade" mode="out-in">
            <div v-if="status === 'loading'" key="loading">
                <div class="row mb-4">
                    <div v-for="i in 7" :key="i" class="col">
                        <SkeletonBlock width="100%" height="2rem" shape="rect" class="mb-2" />
                    </div>
                </div>
                <div class="row">
                    <div v-for="i in 28" :key="i" class="col">
                        <SkeletonBlock width="100%" height="3rem" shape="rect" class="mb-2" />
                    </div>
                </div>
            </div>
            <div v-else key="content">
                <ScheduleTools :mode="mode" :saving="saving" @set-mode="setMode"></ScheduleTools>
                <ScheduleCalendar :month-info="calendar.info" :displayed-days="calendar.days" :is-current-month="calendar.isCurrentMonth" :interactive="true" @change-month="changeMonth" @day-click="handleDayClick"></ScheduleCalendar>
                <section class="d-grid d-sm-flex justify-content-sm-center gap-2 mt-4">
                    <button class="btn btn-secondary px-4 rounded-pill" type="button" @click="resetSchedule">Reset</button>
                    <button class="btn btn-primary px-4 rounded-pill" type="button" :disabled="!dirty || saving" @click="saveSchedule">
                        <span v-if="saving" class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                        Save
                    </button>
                </section>
            </div>
        </Transition>
        <TimeRangeModal :show="showTimeModal" :modal-data="modalData" @close="closeModal" @save="saveTime"></TimeRangeModal>
    </main>
</template>

<script>
import { getDateKey } from '../../core/utils.js';
import { computed, inject } from 'vue';
import { ToastKey } from '../../core/keys.js';
import { store } from '../../core/store.js';
import { auth } from '../../core/auth.js';
import { ScheduleApi } from '../../api/ScheduleApi.js';
import { ApiError } from '../../api/ApiError.js';
import { CalendarMonth } from '../../models/CalendarMonth.js';
import { DateRange } from '../../models/DateRange.js';
import { Schedule } from '../../collections/Schedule.js';
import ScheduleTools from '../../components/schedule/ScheduleTools.vue';
import ScheduleCalendar from '../../components/schedule/ScheduleCalendar.vue';
import TimeRangeModal from '../../components/modals/TimeRangeModal.vue';
import SkeletonBlock from '../../components/skeleton/SkeletonBlock.vue';

const scheduleApi = new ScheduleApi();

/**
 * Personal schedule page with interactive calendar for setting free/busy/off days.
 * Supports quick mode buttons and time range modal for split-day scheduling.
 */
export default {
    name: 'SchedulePage',

    components: { ScheduleTools, ScheduleCalendar, TimeRangeModal, SkeletonBlock },
    setup() {
        const toast = inject(ToastKey);
        /**
         * Current user ID from the auth state, or null if signed out.
         * @returns {string|null}
         */
        const currentUser = computed(() => auth.user ? auth.user.id : null);
        return { toast, currentUser };
    },
    data() {
        return {
            today: new Date(),
            currentMonthView: new Date(),
            mode: null, // 'free', 'busy', or 'remove'
            showTimeModal: false,
            modalData: {
                date: null,
                mode: 'free',
                startTime: '',
                endTime: ''
            },
            // Loading state
            status: 'loading',
            // Working copy — only Save writes this to the API
            workingCopy: new Schedule(),
            // Whether the working copy differs from what was last saved
            dirty: false,
            // Save in-flight flag
            saving: false
        };
    },
    created() {
        this.loadSchedule();
    },
    computed: {
        /**
         * The working copy schedule used for all edits.
         * @returns {Schedule}
         */
        schedules() {
            return this.workingCopy;
        },
        calendar() {
            // SchedulePage can't go before the current month
            const startOfThisMonth = new Date(this.today.getFullYear(), this.today.getMonth(), 1);
            const range = new DateRange(startOfThisMonth, null);
            return new CalendarMonth(this.currentMonthView, { range, schedule: this.schedules, today: this.today });
        }
    },
    methods: {
        /**
         * Load the user's schedule from the API into the working copy and store.
         */
        async loadSchedule() {
            this.status = 'loading';
            try {
                const schedule = await scheduleApi.get();
                this.workingCopy = schedule;
                store.schedule = schedule;
                store.status.schedule = 'ready';
                this.status = 'ready';
                this.dirty = false;
            } catch (err) {
                if (err instanceof ApiError && err.isUnauthorized) {
                    return;
                }
                store.status.schedule = 'error';
                this.status = 'ready';
            }
        },

        /**
         * Save the working copy to the API and update the store.
         * The Save button is disabled when clean (no unsaved changes).
         */
        async saveSchedule() {
            if (!this.dirty || this.saving) return;
            this.saving = true;
            try {
                const saved = await scheduleApi.save(this.workingCopy);
                store.schedule = saved;
                store.status.schedule = 'ready';
                this.dirty = false;
                this.toast.success('Schedule saved successfully!');
            } catch (err) {
                this.toast.error('Failed to save schedule.');
            } finally {
                this.saving = false;
            }
        },
        changeMonth(offset) {
            const newCalendar = this.calendar.shift(offset);
            this.currentMonthView = newCalendar.viewDate;
        },
        setMode(newMode) {
            this.mode = (this.mode === newMode) ? null : newMode;
        },
        handleDayClick(dayObj) {
            if (dayObj.isPast) return;

            if (this.mode === 'remove') {
                this.schedules.remove(dayObj.dateKey);
                this.dirty = true;
            } else if (this.mode) {
                // Quick action: Apply mode directly to the day
                this.schedules.set(dayObj.dateKey, {
                    mode: this.mode,
                    startTime: '',
                    endTime: ''
                });
                this.dirty = true;
            } else {
                // Open modal for detailed time setting
                this.openTimeModal(dayObj);
            }
        },
        openTimeModal(dayObj) {
            const entry = this.schedules.get(dayObj.dateKey);
            this.modalData = {
                date: dayObj.date,
                mode: entry ? entry.mode : 'free',
                startTime: entry ? entry.startTime : '',
                endTime: entry ? entry.endTime : ''
            };
            this.showTimeModal = true;
        },
        closeModal() {
            this.showTimeModal = false;
        },
        saveTime() {
            if (!this.modalData.startTime || !this.modalData.endTime) {
                this.toast.error("Please select both start and end times.");
                return;
            }
            const key = getDateKey(this.modalData.date);
            this.schedules.set(key, {
                mode: this.modalData.mode,
                startTime: this.modalData.startTime,
                endTime: this.modalData.endTime
            });
            this.dirty = true;
            this.closeModal();
        },
        resetSchedule() {
            this.workingCopy = new Schedule();
            this.dirty = true;
        }
    }
};
</script>

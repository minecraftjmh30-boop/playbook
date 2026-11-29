<template>
    <BaseModal :show="show" title="Set Time Range" @close="$emit('close')">
        <div class="mb-3">
            <label class="form-label" :for="`${inputIdPrefix}-mode`">Type</label>
            <select :id="`${inputIdPrefix}-mode`" class="form-select" v-model="modalData.mode">
                <option value="free">Free</option>
                <option value="busy">Busy</option>
            </select>
        </div>
        <div class="row">
            <div class="col">
                <label class="form-label" :for="`${inputIdPrefix}-start-time`">Start Time</label>
                <input :id="`${inputIdPrefix}-start-time`" type="time" class="form-control" v-model="modalData.startTime">
            </div>
            <div class="col">
                <label class="form-label" :for="`${inputIdPrefix}-end-time`">End Time</label>
                <input :id="`${inputIdPrefix}-end-time`" type="time" class="form-control" v-model="modalData.endTime">
            </div>
        </div>
        <template #footer>
            <button type="button" class="btn btn-secondary" @click="$emit('close')">Cancel</button>
            <button type="button" class="btn btn-primary" @click="$emit('save')">Save</button>
        </template>
    </BaseModal>
</template>

<script>
import BaseModal from './BaseModal.vue';

let nextTimeRangeModalId = 0;

/**
 * Modal for setting a time range with mode (free/busy), start time, and end time.
 * Uses v-model via modalData prop and emits close/save events.
 */
export default {
    name: 'TimeRangeModal',
    components: { BaseModal },
    data() {
        return {
            inputIdPrefix: `time-range-${nextTimeRangeModalId++}`
        };
    },
    props: {
        /** Whether the modal is visible. */
        show: {
            type: Boolean,
            default: false
        },
        /** Modal data object with mode, startTime, and endTime. */
        modalData: {
            type: Object,
            required: true
        }
    },
    emits: ['close', 'save'],
};
</script>

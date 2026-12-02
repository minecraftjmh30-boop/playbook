<template>
    <div class="card mb-4">
        <div class="card-header d-flex justify-content-between align-items-center">
            <span>Huddle Details</span>
            <button v-if="isOwner && !editing" class="btn btn-warning btn-sm" @click="startEdit">Edit</button>
        </div>
        <div class="card-body">
            <div v-if="!editing">
                <h5 class="mt-0">{{ huddle.name }}</h5>
                <p class="description-scroll">{{ huddle.description }}</p>
                <hr>
                <h6 class="mt-0">Location & Code</h6>
                <div class="row">
                    <div class="col-12 col-sm-6">
                        <p>
                            <i class="bi bi-geo-alt"></i>
                            <a v-if="mapSearchUrl" :href="mapSearchUrl">{{ huddle.location }}</a>
                            <span v-else>{{ huddle.location }}</span>
                        </p>
                    </div>
                    <div class="col-12 col-sm-6">
                        <p class="mb-0">Huddle Code: <strong>{{ huddle.code }}</strong></p>
                        <button class="btn btn-link btn-sm p-0 mt-1" @click="copyInviteLink" title="Copy invite link">
                            <i class="bi bi-link-45deg"></i> Copy invite link
                        </button>
                    </div>
                </div>
                <p v-if="huddle.startDate && huddle.endDate">Time frame: {{ formatDate(huddle.startDate) }} to {{ formatDate(huddle.endDate) }}</p>
                <p v-else-if="huddle.startDate">Starts: {{ formatDate(huddle.startDate) }}</p>
                <p v-else-if="huddle.endDate">Ends: {{ formatDate(huddle.endDate) }}</p>
                <p v-else class="text-muted">No time frame set</p>
            </div>
            <div v-else>
                <div class="mb-3"><label class="form-label" :for="`${inputIdPrefix}-name`">Name</label><input :id="`${inputIdPrefix}-name`" type="text" class="form-control" v-model="editName"></div>
                <div class="mb-3"><label class="form-label" :for="`${inputIdPrefix}-description`">Description</label><textarea :id="`${inputIdPrefix}-description`" class="form-control" rows="3" v-model="editDescription"></textarea></div>
                <div class="mb-3"><label class="form-label" :for="`${inputIdPrefix}-location`">Location</label><input :id="`${inputIdPrefix}-location`" type="text" class="form-control" v-model="editLocation"></div>
                <div class="row">
                    <div class="col-md-6 mb-3"><label class="form-label" :for="`${inputIdPrefix}-start-date`">Time Frame Start (Optional)</label><input :id="`${inputIdPrefix}-start-date`" type="datetime-local" class="form-control" v-model="editStartDate"></div>
                    <div class="col-md-6 mb-3"><label class="form-label" :for="`${inputIdPrefix}-end-date`">Time Frame End (Optional)</label><input :id="`${inputIdPrefix}-end-date`" type="datetime-local" class="form-control" v-model="editEndDate" :min="editStartDate || undefined"></div>
                </div>
                <p class="form-text">Changing the time frame clears all planned dates.</p>
                <div class="d-grid d-sm-flex gap-2">
                    <button class="btn btn-primary btn-sm" @click="saveEdit">Save</button>
                    <button class="btn btn-secondary btn-sm" @click="cancelEdit">Cancel</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { inject } from 'vue';
import { formatDate, sanitizeInput } from '../../core/utils.js';
import { ToastKey } from '../../core/keys.js';
import { DateRange } from '../../models/DateRange.js';

let nextHuddleDetailsId = 0;

/**
 * Displays huddle details and provides an inline quick-edit form.
 * Does not mutate the huddle prop; emits `save` with the new values
 * so the parent page can call the API.
 */
export default {
    name: 'HuddleDetails',

    props: {
        /** Huddle model instance to display. */
        huddle: {
            type: Object,
            required: true
        },
        /** Current user ID for owner check. */
        currentUser: {
            type: String,
            default: null
        }
    },

    emits: ['save'],

    setup() {
        const toast = inject(ToastKey);
        return { toast, formatDate };
    },

    computed: {
        /** Whether the current user is the huddle owner. */
        isOwner() {
            return this.huddle.isOwner(this.currentUser);
        },
        mapSearchUrl() {
            const location = this.huddle.location?.trim();
            if (!location || location.toLowerCase() === 'virtual') return null;
            return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
        }
    },

    data() {
        return {
            inputIdPrefix: `huddle-details-${nextHuddleDetailsId++}`,
            editing: false,
            editName: '',
            editDescription: '',
            editLocation: '',
            editStartDate: '',
            editEndDate: ''
        };
    },

    methods: {
        /**
         * Start editing by populating local fields from the huddle prop.
         */
        startEdit() {
            this.editName = this.huddle.name;
            this.editDescription = this.huddle.description;
            this.editLocation = this.huddle.location;
            this.editStartDate = this.huddle.startDate || '';
            this.editEndDate = this.huddle.endDate || '';
            this.editing = true;
        },

        /**
         * Validate and emit the save event with sanitized values.
         * The parent page is responsible for calling the API.
         */
        saveEdit() {
            if (!this.editName.trim()) {
                this.toast.error('Name cannot be empty.');
                return;
            }
            if (!new DateRange(this.editStartDate, this.editEndDate).isValid) {
                this.toast.error('End time cannot be before start time.');
                return;
            }
            const name = sanitizeInput(this.editName.trim());
            const description = sanitizeInput(this.editDescription.trim());
            const location = sanitizeInput(this.editLocation.trim()) || 'Virtual';
            this.editing = false;
            this.$emit('save', {
                name,
                description,
                location,
                startDate: this.editStartDate || null,
                endDate: this.editEndDate || null
            });
        },

        /**
         * Cancel editing without saving.
         */
        cancelEdit() {
            this.editing = false;
        },

        /**
         * Copy the shareable invite link to the clipboard.
         * Falls back to a read-only input if clipboard API is unavailable.
         */
        copyInviteLink() {
            const link = `${window.location.origin}/huddle?code=${this.huddle.code}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(link).then(() => {
                    this.toast.success('Link copied to clipboard!');
                }).catch(() => {
                    this.fallbackCopy(link);
                });
            } else {
                this.fallbackCopy(link);
            }
        },

        /**
         * Fallback copy method using a temporary read-only input element.
         * @param {string} text
         */
        fallbackCopy(text) {
            this.toast.info('Invite link: ' + text);
        }
    }
};
</script>

<style scoped>
.description-scroll {
    line-height: 1.5;
    max-height: 6em;
    overflow-y: auto;
}
</style>

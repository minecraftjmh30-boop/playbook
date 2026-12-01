<template>
    <main class="container flex-grow-1">
        <header class="bg-primary text-white py-3 mb-4">
            <div class="container"><h1 v-if="isEditMode">Edit Huddle</h1><h1 v-else>Create a New Huddle</h1></div>
        </header>
        <div class="row justify-content-center">
            <div class="col-md-6">
                <div class="card shadow">
                    <div class="card-body">
                        <Transition name="fade" mode="out-in">
                            <div v-if="status === 'loading'" key="loading" class="mb-4">
                                <SkeletonBlock shape="text" width="60%" height="1.25rem" class="mb-3" />
                                <SkeletonBlock shape="text" width="100%" height="1rem" class="mb-3" />
                                <SkeletonBlock shape="text" width="80%" height="1rem" class="mb-3" />
                                <SkeletonBlock shape="text" width="100%" height="3rem" class="mb-3" />
                                <SkeletonBlock shape="text" width="70%" height="1rem" class="mb-3" />
                                <div class="row">
                                    <div class="col-md-6 mb-3"><SkeletonBlock shape="text" width="100%" height="2.4rem" /></div>
                                    <div class="col-md-6 mb-3"><SkeletonBlock shape="text" width="100%" height="2.4rem" /></div>
                                </div>
                            </div>
                            <form v-else key="content" @submit.prevent="handleSubmit" novalidate>
                                <div class="mb-3">
                                    <label for="name" class="form-label">Huddle Name</label>
                                    <input type="text" class="form-control" :class="{'is-invalid': submitted && formErrors.name, 'is-valid': submitted && !formErrors.name && huddle.name}" id="name" v-model="huddle.name" required minlength="3" placeholder="Enter huddle name">
                                    <div class="invalid-feedback">{{ formErrors.name }}</div>
                                </div>
                                <div class="mb-3">
                                    <label for="description" class="form-label">Description</label>
                                    <textarea class="form-control" :class="{'is-invalid': submitted && formErrors.description, 'is-valid': submitted && !formErrors.description && huddle.description}" id="description" rows="3" v-model="huddle.description" required placeholder="Enter huddle description"></textarea>
                                    <div class="invalid-feedback">{{ formErrors.description }}</div>
                                </div>
                                <div class="mb-3">
                                    <label for="location" class="form-label">Location</label>
                                    <input type="text" class="form-control" :class="{'is-invalid': submitted && formErrors.location, 'is-valid': submitted && !formErrors.location && huddle.location}" id="location" v-model="huddle.location" required placeholder="Enter location">
                                    <div class="invalid-feedback">{{ formErrors.location }}</div>
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3"><label for="startDate" class="form-label">Time Frame Start (Optional)</label><input type="datetime-local" class="form-control" id="startDate" v-model="huddle.startDate"></div>
                                    <div class="col-md-6 mb-3"><label for="endDate" class="form-label">Time Frame End (Optional)</label><input type="datetime-local" class="form-control" :class="{'is-invalid': submitted && formErrors.timeFrame}" id="endDate" v-model="huddle.endDate" :min="huddle.startDate || undefined"><div v-if="submitted && formErrors.timeFrame" class="invalid-feedback d-block">{{ formErrors.timeFrame }}</div></div>
                                </div>
                                <div class="d-grid d-sm-flex justify-content-sm-between gap-2">
                                    <a href="#" @click.prevent="cancel" class="btn btn-secondary">Cancel</a>
                                    <button v-if="isEditMode" type="submit" class="btn btn-warning" :disabled="saving">
                                        <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
                                        Update Huddle
                                    </button>
                                    <button v-else type="submit" class="btn btn-success" :disabled="saving">
                                        <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
                                        Create Huddle
                                    </button>
                                </div>
                            </form>
                        </Transition>
                    </div>
                </div>
            </div>
        </div>
    </main>
</template>

<script>
import { sanitizeInput } from '../../core/utils.js';
import { computed, inject } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ToastKey } from '../../core/keys.js';
import { store } from '../../core/store.js';
import { auth } from '../../core/auth.js';
import { Huddle } from '../../models/Huddle.js';
import { HuddleApi } from '../../api/HuddleApi.js';
import { ApiError } from '../../api/ApiError.js';
import SkeletonBlock from '../../components/skeleton/SkeletonBlock.vue';

const huddleApi = new HuddleApi();

/**
 * Create/Edit huddle page. Loads an existing huddle for editing when
 * ?id= is present, otherwise creates a new one.
 */
export default {
    name: 'CreateHuddlePage',
    components: { SkeletonBlock },
    setup() {
        const toast = inject(ToastKey);
        const route = useRoute();
        const router = useRouter();
        /**
         * Current user ID from the auth state, or null if signed out.
         * @returns {string|null}
         */
        const currentUser = computed(() => auth.user ? auth.user.id : null);
        return { toast, route, router, currentUser };
    },
    data() {
        const rawId = this.route.query.id;

        return {
            editId: rawId || null,
            huddle: new Huddle(),
            formErrors: {
                name: '',
                description: '',
                location: '',
                timeFrame: ''
            },
            submitted: false,
            status: 'idle',
            saving: false
        };
    },
    computed: {
        isEditMode() {
            return this.editId !== null;
        }
    },
    created() {
        if (this.isEditMode) {
            this.loadHuddleForEdit();
        } else {
            this.setDefaultValues();
        }
    },
    methods: {
        /**
         * Load an existing huddle from the API (or store) for editing.
         * Shows skeleton blocks while the huddle is fetched.
         */
        async loadHuddleForEdit() {
            const existing = store.huddles.findById(this.editId);
            if (existing) {
                if (!existing.isOwner(this.currentUser)) {
                    this.toast.error('You can only edit huddles you own.');
                    this.router.push('/');
                    return;
                }
                this.huddle = existing.clone();
                this.status = 'ready';
            } else {
                this.status = 'loading';
                try {
                    const huddle = await huddleApi.get(this.editId);
                    if (!huddle.isOwner(this.currentUser)) {
                        this.toast.error('You can only edit huddles you own.');
                        this.router.push('/');
                        return;
                    }
                    this.huddle = huddle.clone();
                    store.huddles.upsert(huddle);
                    this.status = 'ready';
                } catch (err) {
                    if (err instanceof ApiError) {
                        this.toast.error(err.message || 'Failed to load huddle');
                    }
                    this.router.push('/');
                }
            }
        },
        /**
         * Set default values for a new huddle: location 'Virtual' and
         * time frame pre-filled with today to today + 14 days.
         */
        setDefaultValues() {
            this.huddle.location = 'Virtual';
            const now = new Date();
            this.huddle.startDate = this.toLocalISOString(now);
            const endDate = new Date(now);
            endDate.setDate(endDate.getDate() + 14);
            this.huddle.endDate = this.toLocalISOString(endDate);
        },
        /**
         * Convert a Date to a datetime-local input value string (YYYY-MM-DDTHH:MM).
         * @param {Date} date
         * @returns {string}
         */
        toLocalISOString(date) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day}T${hours}:${minutes}`;
        },
        validateForm() {
            this.formErrors = this.huddle.validate();
            return this.huddle.isValid();
        },
        /**
         * Handle form submission: create or update the huddle via the API.
         */
        async handleSubmit() {
            this.submitted = true;

            if (!this.validateForm()) {
                this.toast.error('Please fill in all required fields correctly.');
                return;
            }

            this.saving = true;
            try {
                const sanitizedName = sanitizeInput(this.huddle.name.trim());
                const sanitizedDescription = sanitizeInput(this.huddle.description.trim());
                const sanitizedLocation = sanitizeInput(this.huddle.location.trim()) || 'Virtual';

                this.huddle.name = sanitizedName;
                this.huddle.description = sanitizedDescription;
                this.huddle.location = sanitizedLocation;
                this.huddle.startDate = this.huddle.startDate || null;
                this.huddle.endDate = this.huddle.endDate || null;

                if (this.isEditMode) {
                    const updated = await huddleApi.update(this.huddle);
                    store.huddles.upsert(updated);
                    this.toast.success(`Huddle "${sanitizedName}" updated successfully!`);
                    this.router.push({ path: '/huddle', query: { id: this.editId } });
                } else {
                    const created = await huddleApi.create(this.huddle);
                    store.huddles.upsert(created);
                    this.toast.success(`Huddle "${sanitizedName}" created successfully!`);
                    this.router.push('/');
                }
            } catch (err) {
                if (err instanceof ApiError && err.fields) {
                    this.formErrors.name = err.fields.name || '';
                    this.formErrors.description = err.fields.description || '';
                    this.formErrors.location = err.fields.location || '';
                    this.formErrors.timeFrame = err.fields.timeFrame || '';
                } else {
                    this.toast.error(err.message || 'Failed to save huddle');
                }
            } finally {
                this.saving = false;
            }
        },
        cancel() {
            this.router.push('/');
        }
    }
};
</script>
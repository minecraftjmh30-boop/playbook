<template>
    <div v-if="show" class="modal fade show d-block modal-overlay" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">{{ title }}</h5>
                    <button type="button" class="btn-close" @click="handleClose"></button>
                </div>
                <div class="modal-body">
                    <div v-for="field in fields" :key="field.id" class="mb-3">
                        <label class="form-label">{{ field.label }}</label>
                        <input v-if="field.type === 'text' || field.type === 'password' || field.type === 'email'" :type="field.type" class="form-control" :placeholder="field.placeholder" v-model="values[field.id]" @keyup.enter="handleSubmit">
                        <textarea v-else-if="field.type === 'textarea'" class="form-control" :rows="field.rows || 3" :placeholder="field.placeholder" v-model="values[field.id]"></textarea>
                        <select v-else-if="field.type === 'select'" class="form-select" v-model="values[field.id]">
                            <option v-for="opt in field.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" @click="handleClose">Cancel</button>
                    <button type="button" class="btn btn-primary" @click="handleSubmit">{{ submitText }}</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { inject } from 'vue';
import { ToastKey } from '../../core/keys.js';

/**
 * Generic form modal driven by a fields array configuration.
 * Supports text, password, email, textarea, and select inputs.
 * Validates required fields before emitting the submit event.
 */
export default {
    name: 'UnifiedModal',
    props: {
        /** Whether the modal is visible. */
        show: {
            type: Boolean,
            default: false
        },
        /** Modal title text. */
        title: {
            type: String,
            default: 'Modal'
        },
        /** Array of field configs: {id, label, type, placeholder, required, default, options, rows}. */
        fields: {
            type: Array,
            default: () => []
        },
        /** Submit button label. */
        submitText: {
            type: String,
            default: 'Submit'
        }
    },
    emits: ['close', 'submit', 'update:show'],
    setup() {
        const toast = inject(ToastKey);
        return { toast };
    },
    data() {
        return {
            values: {}
        };
    },
    watch: {
        show(newVal) {
            if (newVal) {
                // Initialize field values when modal opens
                this.fields.forEach(field => { this.values[field.id] = field.default || ''; });
            }
        }
    },
    methods: {
        /** Close the modal and emit close event. */
        handleClose() {
            this.$emit('update:show', false);
            this.$emit('close');
        },
        /** Validate required fields and emit submit with collected values. */
        handleSubmit() {
            // Validate required fields
            for (const field of this.fields) {
                if (field.required && !this.values[field.id].trim()) {
                    this.toast.error(`Please fill in ${field.label}.`);
                    return;
                }
            }
            this.$emit('submit', { ...this.values });
            this.handleClose();
        }
    },
};
</script>

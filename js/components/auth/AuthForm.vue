<template>
    <div class="row justify-content-center mt-5">
        <div class="col-md-6 col-lg-4">
            <div class="card shadow">
                <div class="card-body">
                    <h2 class="card-title text-center mb-4">{{ title }}</h2>
                    <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
                    <form @submit.prevent="$emit('submit')" novalidate>
                        <slot></slot>
                        <button type="submit" class="btn btn-primary w-100 mb-3" :disabled="loading" id="submit">
                            <span v-if="loading" class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            {{ submitLabel }}
                        </button>
                        <slot name="provider"></slot>
                    </form>
                    <div class="text-center">
                        <slot name="footer"></slot>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
/**
 * Reusable authentication form wrapper with title, error display,
 * loading state, and a submit button. Uses slots for form fields
 * and footer content.
 */
export default {
    name: 'AuthForm',
    props: {
        /**
         * Title displayed at the top of the form card.
         * @type {string}
         */
        title: {
            type: String,
            default: ''
        },
        /**
         * Error message displayed as an alert above the form fields.
         * @type {string}
         */
        error: {
            type: String,
            default: ''
        },
        /**
         * Whether the submit button is in a loading state (shows spinner and is disabled).
         * @type {boolean}
         */
        loading: {
            type: Boolean,
            default: false
        },
        /**
         * Label text for the submit button.
         * @type {string}
         */
        submitLabel: {
            type: String,
            default: 'Submit'
        }
    },
    emits: ['submit']
};
</script>

<template>
    <div class="toast-container position-fixed bottom-0 end-0 p-3">
        <TransitionGroup name="scale" tag="div">
            <div v-for="toast in toasts" :key="toast.id"
                 class="toast show align-items-center border-0 mb-2"
                 :class="'bg-' + toast.type">
                <div class="d-flex">
                    <div class="toast-text text-white">
                        {{ toast.message }}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Dismiss notification" @click="hide(toast.id)"></button>
                </div>
            </div>
        </TransitionGroup>
        <div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
            <span :key="politeAnnouncement.id">{{ politeAnnouncement.message }}</span>
        </div>
        <div class="visually-hidden" role="alert" aria-live="assertive" aria-atomic="true">
            <span :key="assertiveAnnouncement.id">{{ assertiveAnnouncement.message }}</span>
        </div>
    </div>
</template>

<script>
let nextToastId = 0;

/**
 * Toast notification container that displays auto-dismissing messages.
 * Exposes show(), success(), error(), warning(), info(), and urgent() methods
 * via the component ref for use with the ToastKey injection.
 */
export default {
    name: 'ToastComponent',
    data() {
        return {
            toasts: [],
            politeAnnouncement: { id: -1, message: '' },
            assertiveAnnouncement: { id: -1, message: '' }
        };
    },
    methods: {
        /**
         * Show a toast message.
         * @param {string} message - Toast text.
         * @param {string} type - Bootstrap color type ('success', 'danger', 'warning', 'info').
         * @param {number} duration - Auto-dismiss delay in ms (0 to disable).
         * @param {boolean} assertive - Whether the message requires immediate attention.
         */
        show(message, type = 'info', duration = 3000, assertive = false) {
            const id = nextToastId++;
            this.toasts.push({ id, message, type });
            const announcement = { id, message };
            if (assertive) {
                this.assertiveAnnouncement = announcement;
            } else {
                this.politeAnnouncement = announcement;
            }

            if (duration > 0) {
                setTimeout(() => {
                    this.hide(id);
                }, duration);
            }
        },
        /**
         * Hide a specific toast by ID.
         * @param {number} id - Toast ID.
         */
        hide(id) {
            const index = this.toasts.findIndex(toast => toast.id === id);
            if (index !== -1) {
                this.toasts.splice(index, 1);
            }
        },
        /** Show a success toast. */
        success(message, duration = 3000) {
            this.show(message, 'success', duration);
        },
        /** Show an error toast. */
        error(message, duration = 3000) {
            this.show(message, 'danger', duration);
        },
        /** Show a warning toast. */
        warning(message, duration = 3000) {
            this.show(message, 'warning', duration);
        },
        /** Show an info toast. */
        info(message, duration = 3000) {
            this.show(message, 'info', duration);
        },
        /** Show an urgent error using an assertive live announcement. */
        urgent(message, duration = 3000) {
            this.show(message, 'danger', duration, true);
        }
    }
};
</script>

<style scoped>
.toast-container {
    z-index: 9999;
}
</style>
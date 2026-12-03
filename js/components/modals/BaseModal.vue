<template>
    <Transition name="scale">
        <dialog
            v-if="show"
            ref="dialog"
            class="modal"
            :aria-labelledby="title ? titleId : null"
            :aria-label="title ? null : 'Dialog'"
            aria-modal="true"
            @click="handleDialogClick"
            @cancel.prevent="close"
            @close="handleDialogClose"
        >
            <div class="modal-dialog" :class="dialogClass">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 :id="titleId" class="modal-title">{{ title }}</h5>
                        <button type="button" class="btn-close" aria-label="Close dialog" @click="close"></button>
                    </div>
                    <div class="modal-body">
                        <slot></slot>
                    </div>
                    <div v-if="$slots.footer" class="modal-footer">
                        <slot name="footer"></slot>
                    </div>
                </div>
            </div>
        </dialog>
    </Transition>
</template>

<script>
let nextModalTitleId = 0;

/**
 * Reusable native dialog with a header, close button, and slotted body/footer.
 */
export default {
    name: 'BaseModal',
    props: {
        /** Whether the modal is currently visible. */
        show: {
            type: Boolean,
            default: false
        },
        /** Title text shown in the modal header. */
        title: {
            type: String,
            default: ''
        },
        /** Additional CSS classes for the modal-dialog element (e.g. 'modal-dialog-centered'). */
        dialogClass: {
            type: String,
            default: ''
        }
    },
    emits: ['close'],
    data() {
        return {
            titleId: `base-modal-title-${++nextModalTitleId}`
        };
    },
    watch: {
        show: {
            immediate: true,
            handler(show) {
                if (show) {
                    this.$nextTick(() => this.syncDialog(this.show));
                }
            }
        }
    },
    beforeUnmount() {
        const dialog = this.$refs.dialog;
        if (dialog && dialog.open) {
            dialog.close();
        }
    },
    methods: {
        /**
         * Synchronize native dialog state with the show prop.
         * @param {boolean} show - Whether the dialog should be open.
         * @returns {void}
         */
        syncDialog(show) {
            const dialog = this.$refs.dialog;
            if (!dialog) return;

            if (show && !dialog.open) {
                dialog.showModal();
            } else if (!show && dialog.open) {
                dialog.close();
            }
        },
        /**
         * Close the modal when its backdrop is clicked.
         * @param {MouseEvent} event - The click event.
         * @returns {void}
         */
        handleDialogClick(event) {
            if (event.target === this.$refs.dialog) {
                this.close();
            }
        },
        /** Handle a native dialog dismissal, such as pressing Escape. */
        handleDialogClose() {
            if (this.show) {
                this.close();
            }
        },
        /**
         * Request that the parent close the modal.
         * @returns {void}
         */
        close() {
            this.$emit('close');
        }
    }
};
</script>

<style scoped>
.modal[open] {
    display: block;
}
</style>

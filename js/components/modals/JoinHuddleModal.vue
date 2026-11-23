<template>
    <div v-if="show" class="modal fade show d-block modal-overlay" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Join a Huddle</h5>
                    <button type="button" class="btn-close" @click="$emit('close')"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label">Enter Huddle Code</label>
                        <input type="text" class="form-control" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" placeholder="e.g. 123" @keyup.enter="$emit('join')">
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" @click="$emit('close')">Cancel</button>
                    <button type="button" class="btn btn-primary" @click="$emit('join')">Join</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
/**
 * Simple modal for entering a huddle join code.
 * Uses v-model for the code input and emits close/join events.
 */
export default {
    name: 'JoinHuddleModal',
    props: {
        /** Whether the modal is visible. */
        show: {
            type: Boolean,
            default: false
        },
        /** Current join code value (for v-model). */
        modelValue: {
            type: String,
            default: ''
        }
    },
    emits: ['close', 'join', 'update:modelValue'],
};
</script>

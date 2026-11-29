<template>
    <BaseModal :show="show" title="Join a Huddle" @close="$emit('close')">
        <div class="mb-3">
            <label class="form-label" :for="codeInputId">Enter Huddle Code</label>
            <input :id="codeInputId" type="text" class="form-control" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" placeholder="e.g. 123" @keyup.enter="$emit('join')">
        </div>
        <template #footer>
            <button type="button" class="btn btn-secondary" @click="$emit('close')">Cancel</button>
            <button type="button" class="btn btn-primary" @click="$emit('join')">Join</button>
        </template>
    </BaseModal>
</template>

<script>
import BaseModal from './BaseModal.vue';

let nextJoinHuddleModalId = 0;

/**
 * Simple modal for entering a huddle join code.
 * Uses v-model for the code input and emits close/join events.
 */
export default {
    name: 'JoinHuddleModal',
    components: { BaseModal },
    data() {
        return {
            codeInputId: `join-huddle-code-${nextJoinHuddleModalId++}`
        };
    },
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

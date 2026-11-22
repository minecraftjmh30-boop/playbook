<template>
    <div class="position-relative">
        <i class="bi bi-search position-absolute top-50 end-0 translate-middle-y me-3 text-muted"></i>
        <input
            type="text"
            class="form-control pe-5"
            :placeholder="placeholder"
            :value="modelValue"
            @input="debouncedEmit"
        />
    </div>
</template>

<script>
import { onBeforeUnmount } from 'vue';

export default {
    name: 'SearchInput',
    /**
     * A search input with debounced emission.
     * Uses v-model and emits input after the specified debounce delay.
     */

    props: {
        /** Current bound value. */
        modelValue: {
            type: String,
            default: ''
        },
        /** Placeholder text. */
        placeholder: {
            type: String,
            default: 'Search...'
        },
        /** Debounce delay in milliseconds. */
        debounce: {
            type: Number,
            default: 250
        }
    },

    emits: ['update:modelValue'],

    setup(props, { emit }) {
        let timer = null;

        /**
         * Debounce the input event so rapid typing does not spam the parent.
         * @param {Event} event
         */
        function debouncedEmit(event) {
            if (timer) {
                clearTimeout(timer);
            }
            timer = setTimeout(() => {
                emit('update:modelValue', event.target.value);
                timer = null;
            }, props.debounce);
        }

        onBeforeUnmount(() => {
            if (timer) {
                clearTimeout(timer);
            }
        });

        return { debouncedEmit };
    }
};
</script>

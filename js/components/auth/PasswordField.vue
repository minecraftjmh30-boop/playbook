<template>
    <div class="mb-3">
        <label :for="inputId" class="form-label">{{ label }}</label>
        <div class="input-group">
            <input
                :id="inputId"
                :type="showPassword ? 'text' : 'password'"
                class="form-control"
                :class="{ 'is-invalid': error, 'is-valid': !error && modelValue }"
                name="password"
                :value="modelValue"
                :autocomplete="autocomplete"
                @input="$emit('update:modelValue', $event.target.value)"
                :placeholder="placeholder"
                required
            >
            <button
                type="button"
                class="btn btn-outline-secondary"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
            >
                <i :class="showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'"></i>
            </button>
        </div>
        <div v-if="error" class="invalid-feedback d-block">{{ error }}</div>
        <div v-if="showStrength && modelValue" class="mt-2">
            <div class="progress password-strength-meter">
                <div
                    class="progress-bar"
                    :class="strengthColor"
                    role="progressbar"
                    :style="{ width: strengthPercent + '%' }"
                    :aria-valuenow="strengthPercent"
                    aria-valuemin="0"
                    aria-valuemax="100"
                ></div>
            </div>
            <small class="text-muted">{{ strengthLabel }}</small>
        </div>
    </div>
</template>

<script>
import { ref, computed } from 'vue';

/**
 * Score a password and return a value from 0 to 4.
 * 0 = Weak, 1 = Fair, 2 = Good, 3+ = Strong.
 * Checks length, lowercase, uppercase, digits, and special characters.
 * @param {string} password - The password to score.
 * @returns {number} Score from 0 to 4.
 */
function scorePasswordStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    // Clamp to 0-4 range
    return Math.min(score, 4);
}

export default {
    name: 'PasswordField',
    props: {
        /**
         * The password value (for v-model).
         * @type {string}
         */
        modelValue: {
            type: String,
            default: ''
        },
        /**
         * Label text for the input.
         * @type {string}
         */
        label: {
            type: String,
            default: 'Password'
        },
        /**
         * Error message to display.
         * @type {string}
         */
        error: {
            type: String,
            default: ''
        },
        /**
         * HTML autocomplete attribute value.
         * @type {string}
         */
        autocomplete: {
            type: String,
            default: 'current-password'
        },
        /**
         * Whether to show the password strength meter.
         * @type {boolean}
         */
        showStrength: {
            type: Boolean,
            default: false
        },
        /**
         * Placeholder text for the input.
         * @type {string}
         */
        placeholder: {
            type: String,
            default: 'Enter your password'
        }
    },
    emits: ['update:modelValue'],
    setup(props) {
        const showPassword = ref(false);

        /**
         * Unique input ID for label association.
         * @returns {string}
         */
        const inputId = computed(() => 'password-' + Math.random().toString(36).substring(2, 9));

        /**
         * Password strength score (0-4).
         * @returns {number}
         */
        const strength = computed(() => scorePasswordStrength(props.modelValue));

        /**
         * Human-readable strength label.
         * @returns {string}
         */
        const strengthLabel = computed(() => {
            const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Strong'];
            return labels[strength.value] || 'Weak';
        });

        /**
         * Bootstrap color class for the strength bar.
         * @returns {string}
         */
        const strengthColor = computed(() => {
            const colors = ['bg-danger', 'bg-warning', 'bg-info', 'bg-success', 'bg-success'];
            return colors[strength.value] || 'bg-danger';
        });

        /**
         * Percentage width for the strength progress bar.
         * @returns {number}
         */
        const strengthPercent = computed(() => {
            if (!props.modelValue) return 0;
            return Math.round(((strength.value + 1) / 5) * 100);
        });

        return {
            showPassword,
            inputId,
            strengthLabel,
            strengthColor,
            strengthPercent
        };
    }
};
</script>

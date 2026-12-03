<template>
    <main class="flex-grow-1">
        <AuthForm
            title="Create your account"
            :error="serverError"
            :loading="loading"
            submit-label="Sign Up"
            @submit="handleSubmit"
        >
            <div class="mb-3">
                <label for="username" class="form-label">Username</label>
                <input
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': submitted && formErrors.username, 'is-valid': submitted && !formErrors.username && username }"
                    id="username"
                    name="username"
                    v-model="username"
                    autocomplete="nickname"
                    required
                    minlength="3"
                    maxlength="24"
                    placeholder="Choose a username"
                >
                <div class="invalid-feedback">{{ formErrors.username }}</div>
            </div>

            <div class="mb-3">
                <label for="email" class="form-label">Email</label>
                <input
                    type="email"
                    class="form-control"
                    :class="{ 'is-invalid': submitted && formErrors.email, 'is-valid': submitted && !formErrors.email && email }"
                    id="email"
                    name="email"
                    v-model="email"
                    autocomplete="username"
                    required
                    placeholder="Enter your email"
                >
                <div class="invalid-feedback">{{ formErrors.email }}</div>
            </div>

            <PasswordField
                v-model="password"
                label="Password"
                :error="submitted ? formErrors.password : ''"
                autocomplete="new-password"
                :show-strength="true"
                placeholder="Create a password"
            />

            <div class="mb-3">
                <label for="confirmPassword" class="form-label">Confirm Password</label>
                <input
                    type="password"
                    class="form-control"
                    :class="{ 'is-invalid': submitted && formErrors.confirmPassword, 'is-valid': submitted && !formErrors.confirmPassword && confirmPassword }"
                    id="confirmPassword"
                    name="confirmPassword"
                    v-model="confirmPassword"
                    autocomplete="new-password"
                    required
                    placeholder="Re-enter your password"
                >
                <div class="invalid-feedback">{{ formErrors.confirmPassword }}</div>
            </div>

            <template #footer>
                <p class="mb-0">Already have an account? <router-link to="/login">Log in</router-link></p>
            </template>
        </AuthForm>
    </main>
</template>

<script>
import { inject } from 'vue';
import { useRouter } from 'vue-router';
import { ToastKey } from '../../core/keys.js';
import { signup } from '../../core/auth.js';
import AuthForm from '../../components/auth/AuthForm.vue';
import PasswordField from '../../components/auth/PasswordField.vue';

/**
 * Signup page with username, email, password, and confirm password fields.
 * Validates all fields before creating the account.
 */
export default {
    name: 'SignupPage',
    components: { AuthForm, PasswordField },
    setup() {
        const toast = inject(ToastKey);
        const router = useRouter();
        return { toast, router };
    },
    data() {
        return {
            username: '',
            email: '',
            password: '',
            confirmPassword: '',
            formErrors: {
                username: '',
                email: '',
                password: '',
                confirmPassword: ''
            },
            serverError: '',
            submitted: false,
            loading: false
        };
    },
    methods: {
        /** Validate all signup fields. Returns true if valid. */
        validateForm() {
            let isValid = true;
            this.formErrors = { username: '', email: '', password: '', confirmPassword: '' };

            // Validate username
            if (!this.username || !this.username.trim()) {
                this.formErrors.username = 'Username is required.';
                isValid = false;
            } else if (this.username.trim().length < 3) {
                this.formErrors.username = 'Username must be at least 3 characters.';
                isValid = false;
            } else if (this.username.trim().length > 24) {
                this.formErrors.username = 'Username must be 24 characters or fewer.';
                isValid = false;
            }

            // Validate email
            if (!this.email || !this.email.trim()) {
                this.formErrors.email = 'Email is required.';
                isValid = false;
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) {
                this.formErrors.email = 'Please enter a valid email.';
                isValid = false;
            }

            // Validate password
            if (!this.password) {
                this.formErrors.password = 'Password is required.';
                isValid = false;
            } else if (this.password.length < 8) {
                this.formErrors.password = 'Password must be at least 8 characters.';
                isValid = false;
            } else if (this.password.length > 72) {
                this.formErrors.password = 'Password must be 72 characters or fewer.';
                isValid = false;
            }

            // Validate confirm password
            if (!this.confirmPassword) {
                this.formErrors.confirmPassword = 'Please confirm your password.';
                isValid = false;
            } else if (this.password !== this.confirmPassword) {
                this.formErrors.confirmPassword = 'Passwords do not match.';
                isValid = false;
            }

            return isValid;
        },
        /** Handle form submission: validate, signup, and redirect. */
        async handleSubmit() {
            this.submitted = true;
            this.serverError = '';

            if (!this.validateForm()) {
                return;
            }

            this.loading = true;
            try {
                await signup(this.username.trim(), this.email.trim(), this.password);
                this.toast.success('Account created successfully!');
                this.router.push('/');
            } catch (err) {
                // Handle field-level errors from the server
                if (err.fields) {
                    Object.keys(err.fields).forEach(field => {
                        if (this.formErrors.hasOwnProperty(field)) {
                            this.formErrors[field] = err.fields[field];
                        }
                    });
                }
                this.serverError = err.message || 'Sign up failed. Please try again.';
            } finally {
                this.loading = false;
            }
        }
    }
};
</script>

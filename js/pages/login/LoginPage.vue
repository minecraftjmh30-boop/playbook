<template>
    <main class="flex-grow-1">
        <AuthForm
            title="Welcome back!"
            :error="serverError"
            :loading="loading"
            submit-label="Login"
            @submit="handleSubmit"
        >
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
                autocomplete="current-password"
                placeholder="Enter your password"
            />

            <template #provider>
                <div class="d-flex align-items-center my-3 text-body-secondary">
                    <hr class="flex-grow-1">
                    <span class="px-3">or</span>
                    <hr class="flex-grow-1">
                </div>
                <button
                    type="button"
                    class="btn btn-outline-secondary w-100"
                    :disabled="loading"
                    @click="handleGoogleSignIn"
                >
                    Sign in with Google
                </button>
            </template>

            <template #footer>
                <p class="mb-0">Don't have an account? <router-link to="/signup">Sign up</router-link></p>
            </template>
        </AuthForm>
    </main>
</template>

<script>
import { useRoute, useRouter } from 'vue-router';
import { inject } from 'vue';
import { ToastKey } from '../../core/keys.js';
import { login, loginWithGoogle } from '../../core/auth.js';
import AuthForm from '../../components/auth/AuthForm.vue';
import PasswordField from '../../components/auth/PasswordField.vue';

/**
 * Login page with email and password fields.
 * On success, redirects to the original path or home.
 */
export default {
    name: 'LoginPage',
    components: { AuthForm, PasswordField },
    setup() {
        const toast = inject(ToastKey);
        const route = useRoute();
        const router = useRouter();
        return { toast, route, router };
    },
    data() {
        return {
            email: '',
            password: '',
            formErrors: {
                email: '',
                password: ''
            },
            serverError: '',
            submitted: false,
            loading: false
        };
    },
    methods: {
        /** Validate email and password fields. Returns true if valid. */
        validateForm() {
            let isValid = true;
            this.formErrors = { email: '', password: '' };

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
            }

            return isValid;
        },
        redirectAfterLogin() {
            // Redirect to the original path if it starts with a single /
            const redirect = this.route.query.redirect;
            if (redirect && typeof redirect === 'string' && /^\/(?!\/)/.test(redirect)) {
                this.router.push(redirect);
            } else {
                this.router.push('/');
            }
        },
        /** Handle form submission: validate, login, and redirect. */
        async handleSubmit() {
            this.submitted = true;
            this.serverError = '';

            if (!this.validateForm()) {
                return;
            }

            this.loading = true;
            try {
                await login(this.email.trim(), this.password);
                this.redirectAfterLogin();
            } catch (err) {
                this.serverError = err.message || 'Incorrect email or password.';
            } finally {
                this.loading = false;
            }
        },
        /** Handle Google sign-in and redirect using the same login destination. */
        async handleGoogleSignIn() {
            this.serverError = '';
            this.loading = true;
            try {
                await loginWithGoogle();
                this.redirectAfterLogin();
            } catch (err) {
                if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(err.code)) {
                    this.serverError = err.message || 'Google sign-in failed. Please try again.';
                }
            } finally {
                this.loading = false;
            }
        }
    }
};
</script>

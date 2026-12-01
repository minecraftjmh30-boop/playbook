<template>
    <!-- I'M SORRY TYLER PLEASE DON'T HURT ME!!! — theme now lives here instead of in bootstrap.js -->
    <div class="d-flex flex-column min-vh-100 bg-body text-body" :data-bs-theme="theme">
        <ToastComponent ref="toast" />
        <AppHeader :user="auth.user" :is-admin="isAdmin" @logout="handleLogout" @open-join="showJoinModal = true" />
        <router-view v-slot="{ Component }">
            <Transition name="fade" mode="out-in">
                <component :is="Component" />
            </Transition>
        </router-view>
        <AppFooter />
        <JoinHuddleModal :show="showJoinModal" v-model="joinCode" @close="showJoinModal = false" @join="handleJoin" />
    </div>
</template>

<script>
import { computed, provide, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getTheme } from './core/utils.js';
import { ToastKey } from './core/keys.js';
import { auth, logout, isAdmin } from './core/auth.js';
import { resetStore } from './core/store.js';
import { HuddleApi } from './api/HuddleApi.js';
import AppHeader from './components/main/AppHeader.vue';
import AppFooter from './components/main/AppFooter.vue';
import ToastComponent from './components/ui/Toast.vue';
import JoinHuddleModal from './components/modals/JoinHuddleModal.vue';

export default {
    name: 'App',
    components: { AppHeader, AppFooter, ToastComponent, JoinHuddleModal },
    setup() {
        const toast = ref(null);
        const route = useRoute();
        const router = useRouter();
        const showJoinModal = ref(false);
        const joinCode = ref('');

        provide(ToastKey, toast);

        /**
         * Compute the Bootstrap theme from the user's setting or the system preference.
         * @returns {'light'|'dark'}
         */
        const theme = computed(() => {
            if (auth.user && auth.user.settings && (auth.user.settings.theme === 'light' || auth.user.settings.theme === 'dark')) {
                return auth.user.settings.theme;
            }
            return getTheme();
        });

        /**
         * Watch for the 'not-authorized' notice query parameter.
         * Shows a toast and removes the query so reloading doesn't repeat it.
         */
        watch(() => route.query.notice, (notice) => {
            if (notice === 'not-authorized') {
                if (toast.value) {
                    toast.value.warning('Not authorized');
                }
                router.replace({ query: {} });
            }
        });

        /**
         * Handle logout request from the header.
         * Resets the store so the next sign-in starts with clean data.
         */
        async function handleLogout() {
            if (route.name === 'Huddle' && typeof route.query.id === 'string' && auth.user) {
                try {
                    await new HuddleApi().leave(route.query.id, auth.user.id);
                } catch {
                    if (toast.value) {
                        toast.value.error('Could not leave the huddle. Your membership may remain.');
                    }
                }
            }
            await logout();
            resetStore();
            router.push('/login');
        }

        /**
         * Handle join huddle from the header modal.
         */
        function handleJoin() {
            const code = joinCode.value.trim();
            if (code) {
                showJoinModal.value = false;
                joinCode.value = '';
                router.push({ path: '/huddle', query: { code } });
            }
        }

        return {
            toast,
            auth,
            isAdmin: isAdmin(),
            theme,
            showJoinModal,
            joinCode,
            handleLogout,
            handleJoin
        };
    }
};
</script>

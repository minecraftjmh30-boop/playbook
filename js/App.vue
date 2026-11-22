<template>
    <!-- I'M SORRY TYLER PLEASE DON'T HURT ME!!! — theme now lives here instead of in bootstrap.js -->
    <div class="d-flex flex-column min-vh-100 bg-body text-body" :data-bs-theme="theme">
        <ToastComponent ref="toast" />
        <AppHeader :user="auth.user" :is-admin="isAdmin" @logout="handleLogout" @open-join="showJoinModal = true" />
        <router-view />
        <AppFooter />
        <JoinHuddleModal :show="showJoinModal" v-model="joinCode" @close="showJoinModal = false" @join="handleJoin" />
    </div>
</template>

<script>
import { computed, provide, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getTheme } from './core/utils.js';
import { ToastKey } from './core/keys.js';
import { auth, logout, isAdmin } from './core/auth.js';
import AppHeader from './components/main/AppHeader.vue';
import AppFooter from './components/main/AppFooter.vue';
import ToastComponent from './components/ui/Toast.vue';
import JoinHuddleModal from './components/modals/JoinHuddleModal.vue';

export default {
    name: 'App',
    components: { AppHeader, AppFooter, ToastComponent, JoinHuddleModal },
    setup() {
        const toast = ref(null);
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
         * Handle logout request from the header.
         */
        async function handleLogout() {
            await logout();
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

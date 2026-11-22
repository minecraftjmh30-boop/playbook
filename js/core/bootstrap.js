import { createApp } from 'vue';
import router from './router.js';
import { BaseApi } from '../api/BaseApi.js';
import { auth } from './auth.js';
import { resetStore } from './store.js';
import '../../scss/app.scss';

/**
 * Handle 401 responses from the server: clear the local user state,
 * reset the store so the next sign-in starts clean, and redirect to
 * the login page with the current path as a redirect query.
 *
 * Assigned as a static hook so that js/api/ stays free of router imports.
 */
BaseApi.onUnauthorized = function () {
    auth.user = null;
    resetStore();
    const currentPath = router.currentRoute.value.path;
    const guestOnlyRoutes = ['/login', '/signup'];
    if (guestOnlyRoutes.indexOf(currentPath) === -1) {
        router.push({ name: 'Login', query: { redirect: router.currentRoute.value.fullPath } });
    }
};

/**
 * Bootstrap the single-page Vue app into #app.
 * @param {object} App - The root Vue component (should contain <router-view>).
 */
export function mount(App) {
    // Theme is now set reactively in App.vue via :data-bs-theme binding
    createApp(App).use(router).mount('#app');
}

export { router };

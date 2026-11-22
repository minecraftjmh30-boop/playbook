import { createApp } from 'vue';
import router from './router.js';
import '../../scss/app.scss';

/**
 * Bootstrap the single-page Vue app into #app.
 * @param {object} App - The root Vue component (should contain <router-view>).
 */
export function mount(App) {
    // Theme is now set reactively in App.vue via :data-bs-theme binding
    createApp(App).use(router).mount('#app');
}

export { router };

import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '../pages/home/HomePage.vue';
import LoginPage from '../pages/login/LoginPage.vue';
import SignupPage from '../pages/signup/SignupPage.vue';
import SchedulePage from '../pages/schedule/SchedulePage.vue';
import ProfilePage from '../pages/profile/ProfilePage.vue';
import CreateHuddlePage from '../pages/create-huddle/CreateHuddlePage.vue';
import HuddlePage from '../pages/huddle/HuddlePage.vue';
import NotFoundPage from '../pages/not-found/NotFoundPage.vue';
import { restoreSession, auth, isAdmin, watchAuthState } from './auth.js';
import { BaseApi } from '../api/BaseApi.js';

const routes = [
    { path: '/', name: 'Home', component: HomePage, meta: { requiresAuth: true, title: 'Home | PlayBook' } },
    { path: '/login', name: 'Login', component: LoginPage, meta: { guestOnly: true, title: 'Log in | PlayBook' } },
    { path: '/signup', name: 'Signup', component: SignupPage, meta: { guestOnly: true, title: 'Sign up | PlayBook' } },
    { path: '/schedule', name: 'Schedule', component: SchedulePage, meta: { requiresAuth: true, title: 'My Schedule | PlayBook' } },
    { path: '/profile', name: 'Profile', component: ProfilePage, meta: { requiresAuth: true, title: 'Profile | PlayBook' } },
    { path: '/create-huddle', name: 'CreateHuddle', component: CreateHuddlePage, meta: { requiresAuth: true, title: 'Create Huddle | PlayBook' } },
    { path: '/huddle', name: 'Huddle', component: HuddlePage, meta: { requiresAuth: true, title: 'Huddle | PlayBook' } },
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFoundPage, meta: { title: 'Page not found | PlayBook' } }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

router.afterEach((to, from, failure) => {
    if (!failure) document.title = to.meta.title || 'Page not found | PlayBook';
});

// Assign the unauthorized handler so API calls can redirect on 401
BaseApi.onUnauthorized = () => {
    router.push({ name: 'Login' });
};

// Watch for auth state changes (e.g. logout from another tab)
watchAuthState();

/**
 * Navigation guard: enforce auth state before every route change.
 *
 * - Waits for the session to be restored so the auth.user reactive
 *   state is current before deciding where to send the user.
 * - Redirects unauthenticated users to /login with a redirect query.
 * - Redirects authenticated users away from /login and /signup.
 * - Blocks non-admins from admin routes.
 */
router.beforeEach(async (to) => {
    await restoreSession();
    if (to.meta.requiresAuth && !auth.user) return { name: 'Login', query: { redirect: to.fullPath } };
    if (to.meta.guestOnly && auth.user) return { name: 'Home' };
    if (to.meta.requiresAdmin && !isAdmin()) return { name: 'Home', query: { notice: 'not-authorized' } };
});

export default router;

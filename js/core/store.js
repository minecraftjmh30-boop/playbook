/**
 * Global in-memory application state.
 *
 * Acts as an API cache — data is loaded from the server and persists
 * while navigating between pages (Vue Router keeps the app alive),
 * but is lost on a full page reload.
 */
import { reactive } from 'vue';
import { HuddleCollection } from '../collections/HuddleCollection.js';
import { InvitationCollection } from '../collections/InvitationCollection.js';
import { Schedule } from '../collections/Schedule.js';

/**
 * Reactive store holding all application data.
 *
 * @property {HuddleCollection} huddles - Collection of Huddle instances.
 * @property {InvitationCollection} invitations - All pending invitations.
 * @property {Schedule} schedule - Current user's schedule.
 * @property {{huddles: string, invitations: string, schedule: string}} status - Loading status flags ('idle' | 'loading' | 'ready' | 'error').
 * @property {{huddles: string|null, invitations: string|null, schedule: string|null}} errors - Error messages per resource.
 */
export const store = reactive({
    huddles: new HuddleCollection(),
    invitations: new InvitationCollection(),
    schedule: new Schedule(),
    status: { huddles: 'idle', invitations: 'idle', schedule: 'idle' },
    errors: { huddles: null, invitations: null, schedule: null }
});

/**
 * Reset the store to its initial empty state.
 * Called on logout and from the 401 handler so the next user to sign in
 * does not see the previous user's cached data.
 * Wired where logout is handled (App.vue handler and bootstrap.js onUnauthorized hook),
 * keeping the "only pages (and the shell's logout handler) touch the store" rule.
 */
export function resetStore() {
    store.huddles.clear();
    store.invitations.clear();
    store.schedule.clear();
    store.status.huddles = 'idle';
    store.status.invitations = 'idle';
    store.status.schedule = 'idle';
    store.errors.huddles = null;
    store.errors.invitations = null;
    store.errors.schedule = null;
}

<template>
    <main class="flex-grow-1">
        <AppHero :gradient="gradient" :weather="weather" :loading="weatherStatus === 'loading'"></AppHero>
        <header class="mt-4">
            <div class="container">
                <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
                    <h1 class="mb-0">Your Huddles</h1>
                    <div class="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-lg-end gap-2 flex-lg-grow-1">
                        <div class="home-toolbar__search">
                            <SearchInput v-model="searchQuery" placeholder="Search huddles…" />
                        </div>
                        <div class="d-grid d-sm-flex gap-2">
                            <button class="btn btn-outline-primary" @click="openJoinModal()">Join</button>
                            <router-link to="/create-huddle" class="btn btn-primary">+ Create</router-link>
                        </div>
                        <div class="form-check form-switch mb-0 align-self-start align-self-sm-center">
                            <input id="my-huddles-toggle" v-model="showMyHuddlesOnly" class="form-check-input" type="checkbox" role="switch">
                            <label class="form-check-label" for="my-huddles-toggle">My Huddles</label>
                        </div>
                    </div>
                </div>
            </div>
        </header>
        <section id="huddles">
            <div class="container my-4">
                <Transition name="fade" mode="out-in">
                    <div v-if="status === 'loading'" key="loading" class="row">
                        <HuddleCardSkeleton />
                        <HuddleCardSkeleton />
                        <HuddleCardSkeleton />
                    </div>
                    <ErrorState v-else-if="status === 'error'" key="error" :message="error" @retry="loadHuddles" />
                    <EmptyState v-else-if="huddles.length === 0" key="empty" icon="bi bi-collection" title="Create your first Huddle" message="No huddles on the board yet. Start planning your next get-together with friends.">
                        <router-link to="/create-huddle" class="btn btn-primary">Create Huddle</router-link>
                    </EmptyState>
                    <TransitionGroup v-else name="list" tag="div" class="row huddle-list" key="content">
                        <HuddleCard v-for="huddle in huddles" :key="huddle.id" :huddle="huddle" :current-user="currentUser" @edit="editHuddle" @delete="deleteHuddle" @leave="leaveHuddle"></HuddleCard>
                    </TransitionGroup>
                </Transition>
            </div>
        </section>

        <!-- Invitations section: only shown when there are pending invitations -->
        <section v-if="invitationsLoaded || invitationsStatus === 'loading'" id="invitations">
            <div class="container my-4">
                <div v-if="invitationsStatus === 'loading'">
                    <ListSkeleton :rows="3" />
                </div>
                <InvitationList 
                    v-else-if="pendingInvitations.length > 0" 
                    :invitations="pendingInvitations" 
                    :busy-id="invitationsBusyId"
                    @accept="acceptInvitation"
                    @decline="declineInvitation"
                />
            </div>
        </section>
        <JoinHuddleModal :show="showJoinModal" v-model="joinCode" @close="showJoinModal = false" @join="joinHuddle"></JoinHuddleModal>
        <ConfirmModal ref="confirm" />
    </main>
</template>

<script>
import { sanitizeInput } from '../../core/utils.js';
import { computed, inject } from 'vue';
import { useRouter } from 'vue-router';
import { ToastKey } from '../../core/keys.js';
import { store } from '../../core/store.js';
import { auth } from '../../core/auth.js';
import { requireOwner, withConfirm } from '../../decorators/guards.js';
import { HuddleApi } from '../../api/HuddleApi.js';
import { InvitationApi } from '../../api/InvitationApi.js';
import { WeatherApi } from '../../api/WeatherApi.js';
import { ApiError } from '../../api/ApiError.js';
import { getCoordinates } from '../../core/location.js';
import { buildGradient, timeOfDay } from '../../core/gradient.js';
import AppHero from '../../components/main/AppHero.vue';
import HuddleCard from '../../components/huddle/HuddleCard.vue';
import HuddleCardSkeleton from '../../components/skeleton/HuddleCardSkeleton.vue';
import InvitationList from '../../components/huddle/InvitationList.vue';
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue';
import SearchInput from '../../components/ui/SearchInput.vue';
import ErrorState from '../../components/ui/ErrorState.vue';
import EmptyState from '../../components/ui/EmptyState.vue';
import JoinHuddleModal from '../../components/modals/JoinHuddleModal.vue';
import ConfirmModal from '../../components/modals/ConfirmModal.vue';

const huddleApi = new HuddleApi();
const invitationApi = new InvitationApi();
const weatherApi = new WeatherApi();

/**
 * Home page showing huddle cards and pending invitations.
 * Supports search, filtering by membership, and joining via code.
 */
export default {
    name: 'HomePage',
    components: { AppHero, HuddleCard, HuddleCardSkeleton, InvitationList, ListSkeleton, SearchInput, ErrorState, EmptyState, JoinHuddleModal, ConfirmModal },
    setup() {
        const toast = inject(ToastKey);
        const router = useRouter();
        /**
         * Current user ID from the auth state, or null if signed out.
         * @returns {string|null}
         */
        const currentUser = computed(() => auth.user ? auth.user.id : null);
        return { toast, router, currentUser };
    },
    data() {
        return {
            showJoinModal: false,
            joinCode: '',
            showMyHuddlesOnly: false,
            searchQuery: '',
            status: 'idle',
            error: null,
            weather: null,
            weatherStatus: 'idle',
            // Invitations
            invitationsStatus: 'idle',
            invitationsBusyId: null
        };
    },
    computed: {
        gradient() {
            const time = timeOfDay(new Date(), this.weather?.sunrise, this.weather?.sunset);
            return buildGradient({ time, weather: this.weather });
        },

        huddles() {
            if (!this.currentUser) {
                return [];
            }

            const list = this.showMyHuddlesOnly
                ? store.huddles.ownedBy(this.currentUser)
                : store.huddles.forMember(this.currentUser);

            return list.filter(huddle => huddle.matches(this.searchQuery));
        },

        /**
         * Pending invitations for the current user.
         * @returns {Array}
         */
        pendingInvitations() {
            if (!this.currentUser) {
                return [];
            }
            return store.invitations.forUser(this.currentUser);
        },

        /**
         * Whether invitations have finished loading (ready or error).
         * @returns {boolean}
         */
        invitationsLoaded() {
            return this.invitationsStatus === 'ready';
        }
    },
    created() {
        this.loadHuddles();
        this.loadInvitations();
    },
    mounted() {
        this.loadWeather();
    },
    methods: {
        async loadWeather() {
            if (auth.user?.settings?.useLocation !== true) return;

            this.weatherStatus = 'loading';
            try {
                const coordinates = await getCoordinates();
                if (coordinates) this.weather = await weatherApi.current(coordinates);
            } catch {
                this.weather = null;
            } finally {
                this.weatherStatus = 'ready';
            }
        },

        /**
         * Load huddles from the API and populate the store.
         * Shows skeleton only if the store is idle (nothing cached yet).
         */
        async loadHuddles() {
            if (this.status === 'idle') {
                this.status = 'loading';
                this.error = null;
            }
            try {
                const huddles = await huddleApi.list();
                store.huddles.setAll(huddles);
                this.status = 'ready';
            } catch (err) {
                if (err instanceof ApiError && err.isUnauthorized) {
                    return;
                }
                this.status = 'error';
                this.error = err.message || 'Failed to load huddles';
            }
        },
        openJoinModal() {
            this.showJoinModal = true;
        },
        /**
         * Join a huddle by code via the API.
         */
        async joinHuddle() {
            const code = sanitizeInput(this.joinCode.trim());
            if (!code) {
                this.toast.error('Please enter a huddle code.');
                return;
            }

            try {
                const { huddle, joined } = await huddleApi.join(code);
                store.huddles.upsert(huddle);
                if (joined) {
                    this.toast.success(`Successfully joined "${huddle.name}"!`);
                } else {
                    this.toast.info('You are already a member of this huddle.');
                }
                this.showJoinModal = false;
                this.joinCode = '';
                this.router.push({ path: '/huddle', query: { id: huddle.id } });
            } catch (err) {
                this.toast.error(err.message || 'Invalid huddle code!');
            }
        },
        editHuddle: requireOwner(
            function (huddle) { return huddle; },
            'You must be the owner to edit this huddle.',
            function (huddle) {
                this.router.push({ path: '/create-huddle', query: { id: huddle.id } });
            }
        ),
        /**
         * Delete a huddle via the API, then remove it from the store.
         */
        deleteHuddle: requireOwner(
            function (id) {
                const huddle = store.huddles.findById(id);
                if (!huddle) return null;
                return huddle;
            },
            'You must be the owner to delete this huddle.',
            withConfirm(
                'Delete Huddle',
                function (id) {
                    const huddle = store.huddles.findById(id);
                    return `Are you sure you want to delete "${huddle.name}"? This action cannot be undone.`;
                },
                async function (id) {
                    await huddleApi.remove(id);
                    store.huddles.removeById(id);
                    this.toast.success('Huddle deleted successfully!');
                }
            )
        ),
        /**
         * Leave a huddle — locally update the store for now until the API supports leave.
         */
        leaveHuddle(huddle) {
            this.$refs.confirm.open({
                title: 'Leave Huddle',
                message: `Are you sure you want to leave "${huddle.name}"?`,
                confirmText: 'Leave',
                variant: 'primary',
                onConfirm: () => {
                    huddle.removeParticipant(this.currentUser);
                    store.huddles.upsert(huddle);
                }
            });
        },
        /**
         * Load pending invitations from the API and populate the store.
         */
        async loadInvitations() {
            if (this.invitationsStatus === 'idle') {
                this.invitationsStatus = 'loading';
            }
            try {
                const invitations = await invitationApi.list();
                store.invitations.setAll(invitations);
                this.invitationsStatus = 'ready';
            } catch (err) {
                if (err instanceof ApiError && err.isUnauthorized) {
                    return;
                }
                // Silently fail — invitations are optional
                this.invitationsStatus = 'ready';
            }
        },

        /**
         * Accept a pending invitation via the API.
         * Upserts the joined huddle into the store and removes the invitation.
         * @param {string} invitationId
         */
        async acceptInvitation(invitationId) {
            this.invitationsBusyId = invitationId;
            try {
                const huddle = await invitationApi.accept(invitationId);
                store.huddles.upsert(huddle);
                store.invitations.removeById(invitationId);
                this.toast.success(`You joined "${huddle.name}"!`);
                // Reload huddles so the new huddle appears in the grid
                await this.loadHuddles();
            } catch (err) {
                this.toast.error('Failed to accept invitation.');
            } finally {
                this.invitationsBusyId = null;
            }
        },

        /**
         * Decline a pending invitation via the API.
         * Removes the invitation from the store.
         * @param {string} invitationId
         */
        async declineInvitation(invitationId) {
            this.invitationsBusyId = invitationId;
            try {
                await invitationApi.decline(invitationId);
                store.invitations.removeById(invitationId);
                this.toast.info('Invitation declined.');
            } catch (err) {
                this.toast.error('Failed to decline invitation.');
            } finally {
                this.invitationsBusyId = null;
            }
        }
    }
};
</script>

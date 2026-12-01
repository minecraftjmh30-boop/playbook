<template>
    <main class="container my-5 flex-grow-1">
        <div class="row">
            <div class="col-md-3">
                <nav class="profile-nav">
                    <ul class="nav flex-column">
                        <li class="nav-item"><a class="nav-link" href="#" @click.prevent="scrollToSection('profile-main')">Profile Info</a></li>
                        <li class="nav-item"><a class="nav-link" href="#" @click.prevent="scrollToSection('profile-huddles')">Huddles I'm In</a></li>
                        <li class="nav-item"><a class="nav-link" href="#" @click.prevent="scrollToSection('profile-friends')">Friends</a></li>
                        <li class="nav-item"><a class="nav-link" href="#" @click.prevent="scrollToSection('profile-settings')">Settings</a></li>
                    </ul>
                </nav>
            </div>
            <div class="col-md-9">
                <section ref="profile-main" class="profile-section mb-5">
                    <h4>Profile Information</h4>
                    <ProfileInfo :user-info="userInfo"></ProfileInfo>
                </section>
                <section ref="profile-huddles" class="profile-section mb-5">
                    <h4>Huddles I'm In</h4>
                    <div class="card mb-4">
                        <div class="card-header">Huddles I'm In</div>
                        <ul class="list-group list-group-flush">
                            <li v-for="huddle in myHuddles" :key="huddle.id" class="list-group-item d-flex justify-content-between align-items-center">
                                <div><strong>{{ huddle.name }}</strong><p class="mb-0 small text-muted huddle-description">{{ huddle.description }}</p></div>
                                <router-link :to="{ path: '/huddle', query: { id: huddle.id } }" class="btn btn-primary btn-sm">Go to Huddle</router-link>
                            </li>
                        </ul>
                        <div v-if="myHuddles.length === 0" class="card-body text-muted text-center">You're not in any huddles yet.</div>
                    </div>
                </section>
                <section ref="profile-friends" class="profile-section mb-5">
                    <h4>Friends</h4>
                    <ProfileFriends :friends="friends" :pending-requests="pendingRequests" :friend-code="friendCode" @remove-friend="removeFriend" @handle-request="handlePendingRequest" @add-friend="addFriend"></ProfileFriends>
                </section>
                <section ref="profile-settings" class="profile-section mb-5">
                    <h4>Settings</h4>
                    <ProfileSettings @logout="handleLogout"></ProfileSettings>
                </section>
            </div>
        </div>
        <ConfirmModal ref="confirm" />
    </main>
</template>

<script>
import { computed, inject } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ToastKey } from '../../core/keys.js';
import { sanitizeInput } from '../../core/utils.js';
import { store } from '../../core/store.js';
import { auth, logout } from '../../core/auth.js';
import ProfileInfo from '../../components/profile/ProfileInfo.vue';
import ProfileFriends from '../../components/profile/ProfileFriends.vue';
import ProfileSettings from '../../components/profile/ProfileSettings.vue';
import ConfirmModal from '../../components/modals/ConfirmModal.vue';

/**
 * Profile page with sections for profile info, huddles, friends, and settings.
 * Supports hash-based navigation to specific sections.
 */
export default {
    name: 'ProfilePage',
    components: { ProfileInfo, ProfileFriends, ProfileSettings, ConfirmModal },
    setup() {
        const toast = inject(ToastKey);
        const route = useRoute();
        const router = useRouter();
        /**
         * Current user ID from the auth state, or null if signed out.
         * @returns {string|null}
         */
        const currentUser = computed(() => auth.user ? auth.user.id : null);
        return { toast, route, router, currentUser };
    },
    data() {
        return {
            userInfo: {
                name: '',
                email: '',
                dateJoined: ''
            },
            friends: [],
            pendingRequests: [],
            friendCode: '',
            // Huddles
            myHuddles: []
        };
    },
    async mounted() {
        this.loadUserData();
        this.loadHuddleData();

        // Handle initial hash in URL
        if (this.route.hash) {
            const targetId = this.route.hash.substring(1);
            this.$nextTick(() => {
                setTimeout(() => {
                    this.scrollToSection(targetId);
                }, 100);
            });
        }
    },
    methods: {
        /** Load user data from auth state. */
        loadUserData() {
            if (auth.user) {
                this.userInfo = {
                    name: auth.user.name,
                    email: auth.user.email,
                    dateJoined: auth.user.dateJoined
                };
                this.friendCode = auth.user.friendCode;
                this.friends = auth.user.searchFriends('');
            }
        },
        /** Load huddles where the user is a member. */
        loadHuddleData() {
            if (this.currentUser) {
                // Huddles where user is a participant
                this.myHuddles = store.huddles.forMember(this.currentUser);
            }
        },
        /** Remove a friend with confirmation. */
        removeFriend(id) {
            this.$refs.confirm.open({
                title: 'Remove Friend',
                message: 'Are you sure you want to remove this friend?',
                onConfirm: () => {
                    this.friends = this.friends.filter(friend => friend.id !== id);
                    this.toast.info('Friend removed.');
                }
            });
        },
        /** Handle pending friend request: add or ignore. */
        handlePendingRequest(id, action) {
            if (action === 'add') {
                const friend = this.pendingRequests.find(pendingRequest => pendingRequest.id === id);
                if (friend) {
                    this.friends.push({ id: friend.name, name: friend.name });
                    this.pendingRequests = this.pendingRequests.filter(pendingRequest => pendingRequest.id !== id);
                    this.toast.success(`Friend request from ${friend.name} accepted.`);
                }
            } else {
                this.pendingRequests = this.pendingRequests.filter(pendingRequest => pendingRequest.id !== id);
                this.toast.info('Friend request declined.');
            }
        },
        /** Add a friend by code. */
        addFriend(code) {
            if (code && code.trim()) {
                const sanitizedCode = sanitizeInput(code.trim());
                this.toast.success(`Friend request sent to: ${sanitizedCode}`);
            }
        },
        /** Smooth-scroll to a profile section and update the URL hash. */
        scrollToSection(sectionId) {
            const ref = this.$refs[sectionId];
            if (ref) {
                ref.scrollIntoView({behavior: 'smooth', block: 'start'});
                this.router.replace({ hash: '#' + sectionId });
            }
        },
        /** Handle logout and redirect to login. */
        async handleLogout() {
            await logout();
            this.router.push('/login');
        }
    }
};
</script>

<style scoped>
.profile-nav { position: sticky; top: 1rem; }
.profile-nav .nav-link { cursor: pointer; white-space: nowrap; }
.profile-section { scroll-margin-top: 2rem; }
.huddle-description { line-height: 1.5; max-height: 6em; overflow-y: auto; }

@media (max-width: 700px) {
    .profile-nav { display: none; }
    .col-md-9 { flex: 0 0 100%; max-width: 100%; }
}
</style>

<template>
    <main class="container my-4 flex-grow-1">
        <!-- Page header row -->
        <div class="d-flex align-items-center mb-4 gap-2">
            <a class="btn btn-link text-decoration-none p-0" href="#" @click.prevent="goHome">
                <i class="bi bi-arrow-left"></i> Back
            </a>
            <template v-if="huddle">
                <h4 class="mb-0 flex-grow-1">{{ huddle.name }}</h4>
                <button v-if="huddle.isOwner(currentUser)" class="btn btn-outline-primary btn-sm" @click="openInviteModal">
                    <i class="bi bi-person-plus me-1"></i>Invite
                </button>
                <button v-if="huddle.isOwner(currentUser)" class="btn btn-outline-secondary btn-sm ms-1" @click="editHuddle">
                    <i class="bi bi-pencil me-1"></i>Edit
                </button>
            </template>
        </div>

        <!-- Standard view block: skeletons → error → content -->
        <template v-if="status === 'loading'">
            <div class="row">
                <div class="col-lg-7">
                    <!-- Details card skeleton -->
                    <div class="card mb-4">
                        <div class="card-header">
                            <SkeletonBlock width="30%" height="1.1rem" shape="text" />
                        </div>
                        <div class="card-body">
                            <SkeletonBlock width="60%" height="1.5rem" shape="text" class="mb-2" />
                            <SkeletonBlock width="100%" height="1rem" shape="text" class="mb-2" />
                            <SkeletonBlock width="80%" height="1rem" shape="text" class="mb-2" />
                            <SkeletonBlock width="50%" height="1rem" shape="text" />
                        </div>
                    </div>
                </div>
                <div class="col-lg-5">
                    <ChatSkeleton />
                    <ListSkeleton :rows="3" />
                </div>
            </div>
        </template>
        <template v-else-if="status === 'error'">
            <div class="text-center py-5">
                <ErrorState title="Huddle Not Found" message="This huddle isn't available." @retry="loadHuddle">
                    <template #action>
                        <a class="btn btn-outline-primary me-2" href="#" @click.prevent="goHome">Go Home</a>
                    </template>
                </ErrorState>
            </div>
        </template>
        <template v-else-if="huddle">
            <div class="row">
                <!-- Left column: Details, schedule, planned dates -->
                <div class="col-lg-7">
                    <HuddleDetails :huddle="huddle" :current-user="currentUser" @save="saveDetails" />

                    <!-- Schedule calendar -->
                    <div class="card mb-4">
                        <div class="card-header d-flex justify-content-between align-items-center">
                            <span>Huddle Schedule</span>
                            <button class="btn btn-outline-primary btn-sm" @click="showCompareSchedules">
                                Compare Schedules
                            </button>
                        </div>
                        <div class="card-body">
                            <ScheduleCalendar :month-info="calendar.info" :displayed-days="calendar.days" :is-current-month="calendar.isCurrentMonth" :interactive="false" :overlay-status="getOverlayStatus" :selected-dates="huddle.selectedDates || []" @change-month="changeMonth" @day-click="handleDayClick"></ScheduleCalendar>
                        </div>
                    </div>

                    <!-- Planned dates -->
                    <div v-if="huddle.selectedDates && huddle.selectedDates.length > 0" class="card mb-4">
                        <div class="card-header">Planned Dates</div>
                        <ul class="list-group list-group-flush">
                            <li v-for="date in huddle.selectedDates" :key="date" class="list-group-item">{{ formatDate(date) }}</li>
                        </ul>
                    </div>

                    <!-- Action buttons -->
                    <div v-if="huddle.isOwner(currentUser)" class="mb-3">
                        <button class="btn btn-outline-danger w-100" @click="deleteHuddle">
                            <i class="bi bi-trash me-1"></i>Delete Huddle
                        </button>
                    </div>
                    <div v-else class="mb-3">
                        <button class="btn btn-outline-danger w-100" @click="leaveHuddle">
                            <i class="bi bi-box-arrow-right me-1"></i>Leave Huddle
                        </button>
                    </div>
                </div>

                <!-- Right column: Chat, Participants -->
                <div class="col-lg-5">
                    <HuddleChat
                        :messages="huddle.messages.items"
                        :current-user="currentUser"
                        :owner-id="huddle.owner"
                        :loading="messagesStatus === 'loading'"
                        :sending="sending"
                        :can-post="true"
                        @send-message="sendMessage"
                        @delete-message="deleteMessage"
                    />
                    <HuddleParticipants
                        :participants="huddle.participantList"
                        :owner-id="huddle.owner"
                        :current-user="currentUser"
                        :pending-ids="huddle.pendingInvites || []"
                        @remove-participant="removeParticipant"
                    />
                </div>
            </div>
        </template>
    </main>
    <ScheduleOverlayModal ref="scheduleOverlay" />
    <InviteFriendsModal ref="inviteFriends" />
    <ConfirmModal ref="confirm" />
</template>

<script>
import { formatDate } from '../../core/utils.js';
import { computed, inject, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ToastKey } from '../../core/keys.js';
import { store } from '../../core/store.js';
import { auth } from '../../core/auth.js';
import { requireOwner, withConfirm } from '../../decorators/guards.js';
import { HuddleApi } from '../../api/HuddleApi.js';
import { MessageApi } from '../../api/MessageApi.js';
import { ScheduleApi } from '../../api/ScheduleApi.js';
import { ApiError } from '../../api/ApiError.js';
import { CalendarMonth } from '../../models/CalendarMonth.js';
import { DateRange } from '../../models/DateRange.js';
import { ScheduleOverlay } from '../../models/ScheduleOverlay.js';
import ScheduleCalendar from '../../components/schedule/ScheduleCalendar.vue';
import HuddleParticipants from '../../components/huddle/HuddleParticipants.vue';
import HuddleDetails from '../../components/huddle/HuddleDetails.vue';
import HuddleChat from '../../components/huddle/HuddleChat.vue';
import ConfirmModal from '../../components/modals/ConfirmModal.vue';
import ScheduleOverlayModal from '../../components/modals/ScheduleOverlayModal.vue';
import InviteFriendsModal from '../../components/modals/InviteFriendsModal.vue';
import ChatSkeleton from '../../components/skeleton/ChatSkeleton.vue';
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue';
import SkeletonBlock from '../../components/skeleton/SkeletonBlock.vue';
import ErrorState from '../../components/ui/ErrorState.vue';

export default {
    name: 'HuddlePage',

    /**
     * The main huddle page — loads details, participants, and chat from the API.
     * Polls for new messages every 5 seconds. Supports join-by-code flow.
     */

    components: {
        ScheduleCalendar, HuddleParticipants, HuddleDetails, HuddleChat,
        ConfirmModal, ScheduleOverlayModal, InviteFriendsModal,
        ChatSkeleton, ListSkeleton, SkeletonBlock, ErrorState
    },

    setup() {
        const toast = inject(ToastKey);
        const route = useRoute();
        const router = useRouter();
        const currentUser = computed(() => auth.user ? auth.user.id : null);
        return { toast, route, router, formatDate, currentUser };
    },

    data() {
        return {
            // Huddle model instance, null while loading
            huddle: null,

            // Loading states
            status: 'loading',
            messagesStatus: 'loading',

            // Chat send in-flight flag
            sending: false,

            // Polling
            pollTimer: null,
            pollRequestInFlight: false,

            // Schedule preview data
            today: new Date(),
            currentMonthView: new Date(),
            schedulesByUser: {},

            // API instances
            huddleApi: new HuddleApi(),
            messageApi: new MessageApi(),
            scheduleApi: new ScheduleApi()
        };
    },

    computed: {
        /**
         * Calendar model for the schedule preview.
         * @returns {CalendarMonth}
         */
        calendar() {
            if (!this.huddle) {
                const range = new DateRange(null, null);
                return new CalendarMonth(this.currentMonthView, { range, schedule: this.schedulesByUser, today: this.today });
            }
            const range = new DateRange(this.huddle.startDate, this.huddle.endDate);
            return new CalendarMonth(this.currentMonthView, { range, schedule: this.schedulesByUser, today: this.today });
        },

        /**
         * Build the schedule overlay once and reuse it for all calendar cells.
         * Uses schedules loaded from the API via ScheduleApi.forHuddle().
         * @returns {ScheduleOverlay}
         */
        overlay() {
            if (!this.huddle) return new ScheduleOverlay({});
            return new ScheduleOverlay(this.schedulesByUser);
        }
    },

    watch: {
        /**
         * Reload when route query changes (e.g. id or code changes).
         * Vue Router reuses the component, so we must watch manually.
         */
        'route.query': {
            handler() {
                this.loadHuddle();
            },
            immediate: false
        }
    },

    created() {
        this.loadHuddle();
    },

    beforeUnmount() {
        // Clear polling interval when leaving the page
        this.stopPolling();
    },

    methods: {
        /**
         * Load the huddle from the API.
         * If ?id= is present, use the store copy immediately if cached, then refresh.
         * If ?code= is present, join via the API first.
         */
        async loadHuddle() {
            this.status = 'loading';
            this.messagesStatus = 'loading';
            this.huddle = null;
            this.stopPolling();

            const idParam = this.route.query.id;
            const codeParam = this.route.query.code;

            try {
                let huddle;

                if (codeParam && this.currentUser) {
                    // Join-by-code flow: explicit API call
                    const result = await this.huddleApi.join(codeParam);
                    huddle = result.huddle;
                    if (result.joined) {
                        this.toast.success(`You joined "${huddle.name}"!`);
                    }
                    // Navigate to the huddle by ID to avoid re-joining on reload
                    this.router.replace({ path: '/huddle', query: { id: huddle.id } });
                } else if (idParam) {
                    // Use store copy immediately if available
                    const cached = store.huddles.findById(idParam);
                    if (cached) {
                        this.huddle = cached;
                        this.status = 'success';
                    }
                    // Always refresh from the API
                    huddle = await this.huddleApi.get(idParam);
                } else {
                    this.status = 'error';
                    return;
                }

                this.huddle = huddle;
                store.huddles.upsert(huddle);
                this.status = 'success';

                // Initialize calendar view to huddle's start month
                if (huddle.startDate) {
                    const startDate = new Date(huddle.startDate);
                    this.currentMonthView = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
                }

                // Load messages
                await this.loadMessages();

                // Load participant schedules for the overlay
                await this.loadSchedules();

                // Start polling for new messages
                this.startPolling();

            } catch (err) {
                if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
                    this.status = 'error';
                } else {
                    this.status = 'error';
                    this.toast.error('Failed to load huddle.');
                }
            }
        },

        /**
         * Load messages for the current huddle from the API.
         */
        async loadMessages() {
            if (!this.huddle) return;
            this.messagesStatus = 'loading';
            try {
                const messages = await this.messageApi.list(this.huddle.id);
                this.huddle.messages.setAll(messages);
                this.messagesStatus = 'success';
            } catch (err) {
                this.messagesStatus = 'error';
                if (err instanceof ApiError && err.status !== 403 && err.status !== 404) {
                    this.toast.error('Failed to load messages.');
                }
            }
        },

        /**
         * Start polling for new messages every 5 seconds.
         */
        startPolling() {
            this.stopPolling();
            this.pollTimer = setInterval(() => {
                this.pollForMessages();
            }, 5000);
        },

        /**
         * Stop the polling interval.
         */
        stopPolling() {
            if (this.pollTimer) {
                clearInterval(this.pollTimer);
                this.pollTimer = null;
            }
            this.pollRequestInFlight = false;
        },

        /**
         * Poll for new messages since the last known message.
         * Skips if a request is already in flight. Stops on 403/404.
         */
        async pollForMessages() {
            if (!this.huddle || this.pollRequestInFlight) return;
            const latestSentAt = this.huddle.messages.latestSentAt;
            if (!latestSentAt) return;

            this.pollRequestInFlight = true;
            try {
                const newMessages = await this.messageApi.list(this.huddle.id, { after: latestSentAt });
                if (newMessages.length > 0) {
                    this.huddle.messages.append(newMessages);
                }
            } catch (err) {
                // Stop polling if we're no longer a member
                if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
                    this.stopPolling();
                }
            } finally {
                this.pollRequestInFlight = false;
            }
        },

        /**
         * Send a chat message via the API.
         * @param {string} text
         */
        async sendMessage(text) {
            if (!text || !text.trim() || !this.huddle || this.sending) return;
            this.sending = true;
            try {
                const msg = await this.messageApi.send(this.huddle.id, text.trim());
                this.huddle.messages.append([msg]);
            } catch (err) {
                this.toast.error('Failed to send message.');
            } finally {
                this.sending = false;
            }
        },

        /**
         * Delete a message by ID via the API.
         * @param {string} messageId
         */
        async deleteMessage(messageId) {
            if (!this.huddle || !messageId) return;
            try {
                await this.messageApi.remove(this.huddle.id, messageId);
                this.huddle.messages.removeById(messageId);
            } catch (err) {
                this.toast.error('Failed to delete message.');
            }
        },

        /**
         * Save huddle details via the API.
         * Called when HuddleDetails emits the save event.
         * @param {object} data - { name, description, location }
         */
        async saveDetails(data) {
            if (!this.huddle) return;
            this.huddle.name = data.name;
            this.huddle.description = data.description;
            this.huddle.location = data.location;
            try {
                const updated = await this.huddleApi.update(this.huddle);
                store.huddles.upsert(updated);
                this.huddle = updated;
                this.toast.success('Huddle details updated!');
            } catch (err) {
                this.toast.error('Failed to update huddle.');
            }
        },

        /**
         * Select or deselect a date as a planned date via the API.
         * @param {string} dateKey
         */
        selectDateAsPlanned: requireOwner(
            function () { return this.huddle; },
            'Only the owner can select planned dates.',
            async function (dateKey) {
                if (!this.huddle) return;
                const isNowPlanned = this.huddle.togglePlannedDate(dateKey, this.currentUser);
                try {
                    const updated = await this.huddleApi.update(this.huddle);
                    store.huddles.upsert(updated);
                    this.huddle = updated;
                    // Reload messages so the system message appears
                    await this.loadMessages();
                    if (isNowPlanned) {
                        // Celebratory toast for adding a date (§2.4 rewards)
                        this.toast.success(`🎉 ${formatDate(dateKey)} added to planned dates!`);
                    } else {
                        this.toast.info(`${formatDate(dateKey)} removed from planned dates.`);
                    }
                } catch (err) {
                    this.toast.error('Failed to update planned dates.');
                }
            }
        ),

        /**
         * Remove a participant via the API. Owner only.
         * @param {string} participantId
         */
        removeParticipant: requireOwner(
            function () { return this.huddle; },
            'Only the owner can remove participants.',
            withConfirm(
                'Remove Participant',
                'Are you sure you want to remove this participant?',
                async function (participantId) {
                    if (!this.huddle) return;
                    try {
                        await this.huddleApi.removeParticipant(this.huddle.id, participantId);
                        // Reload the huddle to get updated participant list
                        const updated = await this.huddleApi.get(this.huddle.id);
                        store.huddles.upsert(updated);
                        this.huddle = updated;
                        this.toast.success('Participant removed.');
                    } catch (err) {
                        this.toast.error('Failed to remove participant.');
                    }
                }
            )
        ),

        /**
         * Leave the huddle via the API. Non-owners only.
         * Removes the huddle from the store and navigates to Home.
         */
        leaveHuddle() {
            if (!this.huddle || this.huddle.isOwner(this.currentUser)) return;
            this.$refs.confirm.open({
                title: 'Leave Huddle',
                message: 'Are you sure you want to leave this huddle?',
                confirmText: 'Leave',
                variant: 'primary',
                onConfirm: async () => {
                    try {
                        await this.huddleApi.leave(this.huddle.id, this.currentUser);
                        store.huddles.removeById(this.huddle.id);
                        this.toast.info('You have left the huddle.');
                        this.router.push('/');
                    } catch (err) {
                        this.toast.error('Failed to leave huddle.');
                    }
                }
            });
        },

        /**
         * Delete the huddle via the API. Owner only.
         */
        deleteHuddle() {
            if (!this.huddle || !this.huddle.isOwner(this.currentUser)) return;
            this.$refs.confirm.open({
                title: 'Delete Huddle',
                message: 'Are you sure you want to delete this huddle? This cannot be undone.',
                confirmText: 'Delete',
                variant: 'danger',
                onConfirm: async () => {
                    try {
                        await this.huddleApi.remove(this.huddle.id);
                        store.huddles.removeById(this.huddle.id);
                        this.toast.success('Huddle deleted.');
                        this.router.push('/');
                    } catch (err) {
                        this.toast.error('Failed to delete huddle.');
                    }
                }
            });
        },

        /**
         * Navigate to the Create/Edit Huddle page.
         */
        editHuddle() {
            if (this.huddle) {
                this.router.push({ path: '/create-huddle', query: { id: this.huddle.id } });
            }
        },

        /**
         * Navigate back to the Home page.
         */
        goHome() {
            this.router.push('/');
        },

        /**
         * Load participant schedules from the API for the availability overlay.
         */
        async loadSchedules() {
            if (!this.huddle) return;
            try {
                this.schedulesByUser = await this.scheduleApi.forHuddle(this.huddle.id);
            } catch (err) {
                // Silently fail — overlay will just be empty
                if (err instanceof ApiError && err.status !== 403 && err.status !== 404) {
                    this.toast.error('Failed to load schedules.');
                }
            }
        },

        /**
         * Schedule methods
         */
        changeMonth(offset) {
            const newCalendar = this.calendar.shift(offset);
            this.currentMonthView = newCalendar.viewDate;
        },

        getOverlayStatus(dateKey) {
            return this.overlay.statusFor(dateKey);
        },

        showScheduleOverlay(day) {
            if (!day || !day.dateKey) return;
            const details = this.overlay.detailsFor(day.dateKey);
            // Map participant IDs to names
            if (this.huddle) {
                details.forEach(d => {
                    d.name = this.huddle.nameOf(d.participant);
                });
            }
            // Order rows: free people first (§2.4 framing)
            details.sort((a, b) => {
                if (a.mode === 'free' && b.mode !== 'free') return -1;
                if (a.mode !== 'free' && b.mode === 'free') return 1;
                return 0;
            });
            this.$refs.scheduleOverlay.open({
                dateKey: day.dateKey,
                title: `Schedule for ${this.formatDate(day.dateKey)}`,
                details,
                selectedDates: this.huddle ? this.huddle.selectedDates || [] : [],
                canSelectDate: !!(this.currentUser && this.huddle && this.huddle.isOwner(this.currentUser)),
                onTogglePlanned: (dateKey) => this.selectDateAsPlanned(dateKey)
            });
        },

        showCompareSchedules() {
            // Show overlay for the first planned date or the first day of the huddle
            if (!this.huddle) return;
            const dates = this.huddle.selectedDates;
            if (dates && dates.length > 0) {
                this.showScheduleOverlay({ dateKey: dates[0], type: 'actual' });
            } else if (this.huddle.startDate) {
                const startDate = new Date(this.huddle.startDate);
                const dateKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
                this.showScheduleOverlay({ dateKey, type: 'actual' });
            }
        },

        handleDayClick(day) {
            if (!day || day.type !== 'actual') return;
            this.showScheduleOverlay(day);
        },

        /**
         * Open the invite friends modal.
         * Friends come from auth.user.friends; no separate load needed.
         */
        openInviteModal() {
            if (!this.huddle || !auth.user) return;
            const friends = auth.user.friends || [];
            this.$refs.inviteFriends.open({
                friends,
                participantIds: this.huddle.participants || [],
                pendingIds: this.huddle.pendingInvites || [],
                onInvite: (friendId) => this.inviteFriend(friendId)
            });
        },

        /**
         * Invite a friend to join the huddle via the API.
         * @param {string} friendId - User ID of the friend to invite.
         */
        async inviteFriend(friendId) {
            if (!this.huddle) return;
            try {
                const updated = await this.huddleApi.invite(this.huddle.id, friendId);
                store.huddles.upsert(updated);
                this.huddle = updated;
                const friendName = this.huddle.nameOf(friendId);
                this.toast.success(`Invitation sent to ${friendName}!`);
            } catch (err) {
                if (err instanceof ApiError && err.status === 409) {
                    this.toast.info('This friend is already invited or a participant.');
                } else {
                    this.toast.error('Failed to send invitation.');
                }
            }
        }
    }
};
</script>


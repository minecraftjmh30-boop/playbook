<template>
    <header>
      <nav class="navbar navbar-expand-lg bg-body-tertiary bg-primary-subtle">
        <div class="container-fluid">
          <router-link class="navbar-brand" to="/">Playbook</router-link>
          <template v-if="user">
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavDropdown" aria-controls="navbarNavDropdown" aria-expanded="false" aria-label="Toggle navigation">
              <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarNavDropdown">
              <ul class="navbar-nav">
                <li class="nav-item"><router-link class="nav-link" to="/">Home</router-link></li>
                <li class="nav-item"><router-link class="nav-link" to="/schedule">Schedule</router-link></li>
                <li class="nav-item dropdown">
                  <a ref="huddleDropdownToggle" class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Huddle</a>
                  <ul class="dropdown-menu">
                    <li><router-link class="dropdown-item" to="/create-huddle">Create Huddle</router-link></li>
                    <li><button type="button" class="dropdown-item" @click="openJoin">Join Huddle</button></li>
                  </ul>
                </li>
                <li class="nav-item dropdown">
                  <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Profile</a>
                  <ul class="dropdown-menu">
                    <li><a class="dropdown-item" href="#" @click.prevent="navigateToProfile('profile-main')" role="button">My Profile</a></li>
                    <li><a class="dropdown-item" href="#" @click.prevent="navigateToProfile('profile-friends')" role="button">Add Friends</a></li>
                    <li><a class="dropdown-item" href="#" @click.prevent="navigateToProfile('profile-settings')" role="button">Settings</a></li>
                    <li><a class="dropdown-item" href="#" @click.prevent="$emit('logout')" role="button">Logout</a></li>
                  </ul>
                </li>
              </ul>
            </div>
          </template>
        </div>
      </nav>
    </header>
</template>

<script>
import { useRouter } from 'vue-router';

/**
 * Main navigation header with brand logo, nav links for Home/Schedule/Huddle/Profile,
 * and dropdown menus for huddle actions and profile settings.
 */
export default {
    name: 'AppHeader',
    props: {
        /**
         * The currently authenticated user object, or null if signed out.
         * @type {object|null}
         */
        user: {
            type: Object,
            default: null
        },
        /**
         * Whether the current user has the admin role.
         * @type {boolean}
         */
        isAdmin: {
            type: Boolean,
            default: false
        }
    },
    emits: ['logout', 'open-join'],
    setup() {
        const router = useRouter();
        return { router };
    },
    methods: {
        /** Open the join dialog and keep a visible focus-return target. */
        openJoin() {
            this.$refs.huddleDropdownToggle.focus();
            this.$emit('open-join');
        },
        /** Navigate to the profile page and scroll to the given section. */
        navigateToProfile(tab) {
            this.router.push({ path: '/profile', hash: '#' + tab });
        }
    }
};
</script>

<style scoped>
.router-link-active {
    font-weight: 700;
}
</style>
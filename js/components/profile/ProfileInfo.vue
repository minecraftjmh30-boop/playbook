<template>
    <div class="card">
        <div class="card-header">Profile Information</div>
        <div class="card-body">
            <p><strong class="me-2">Name:</strong> {{ userInfo.name }}</p>
            <p><strong class="me-2">Email:</strong> {{ userInfo.email }}</p>
            <p><strong class="me-2">Date Joined:</strong> {{ formattedDateJoined }}</p>
        </div>
    </div>
</template>

<script>
/**
 * Displays the user's profile information: name, email, and date joined.
 */
export default {
    name: 'ProfileInfo',
    props: {
        /** User info object with name, email, and dateJoined. */
        userInfo: {
            type: Object,
            default: () => ({ name: '', email: '', dateJoined: '' })
        }
    },
    computed: {
        formattedDateJoined() {
            if (!this.userInfo.dateJoined) {
                return '';
            }
            const date = new Date(this.userInfo.dateJoined);
            return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
        }
    }
};
</script>
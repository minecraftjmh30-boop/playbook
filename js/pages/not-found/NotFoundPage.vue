<template>
    <main class="flex-grow-1 d-flex align-items-center justify-content-center">
        <div class="text-center">
            <h1 class="display-4 mb-3">This play isn't in the playbook</h1>
            <p class="text-muted mb-4">Looks like this page took a detour. It isn't in this playbook, but you can head back home.</p>
            <router-link to="/" class="btn btn-primary">Back to Home</router-link>
        </div>
    </main>
</template>

<script>
/**
 * 404 page displayed when a route is not found.
 */
export default {
    name: 'NotFoundPage'
};
</script>

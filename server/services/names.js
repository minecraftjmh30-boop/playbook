const User = require('../models/User');

/**
 * Resolve a set of user IDs to usernames in a single query.
 * Used by huddle serialization to attach names alongside IDs.
 * @param {Array<string>} userIds - Array of user ID strings to resolve.
 * @returns {Promise<Object<string, string>>} Map of userId to username.
 */
async function namesFor(userIds) {
    if (!userIds || userIds.length === 0) {
        return {};
    }
    const users = await User.find({ _id: { $in: userIds } }).select('_id username');
    const map = {};
    for (const user of users) {
        map[String(user._id)] = user.username;
    }
    return map;
}

/**
 * Collect all unique user IDs from an array of huddle documents.
 * Gathers owner, participants, and pendingInvites from each huddle.
 * @param {Array<import('mongoose').Document>} huddles - Array of huddle documents.
 * @returns {Array<string>} Unique user ID strings.
 */
function collectUserIds(huddles) {
    const ids = new Set();
    for (const h of huddles) {
        if (h.owner) ids.add(String(h.owner));
        (h.participants || []).forEach((p) => ids.add(String(p)));
        (h.pendingInvites || []).forEach((p) => ids.add(String(p)));
    }
    return Array.from(ids);
}

module.exports = { namesFor, collectUserIds };

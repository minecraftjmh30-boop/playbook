/**
 * Explicit serializers that build API response objects field by field.
 * Each function is a whitelist — only the fields it copies are sent to the client.
 * This keeps passwordHash and other private fields out of responses.
 */

/**
 * Serialize a user document to the PublicUser shape: { id, username }.
 * @param {import('mongoose').Document} user - The user document.
 * @returns {{id: string, username: string}}
 */
function publicUser(user) {
    return {
        id: String(user._id),
        username: user.username
    };
}

/**
 * Serialize a user document to the SelfUser shape (the current user's own data).
 * @param {import('mongoose').Document} user - The user document.
 * @param {Array<import('mongoose').Document>} [friends] - Populated friends array, if available.
 * @returns {{id: string, username: string, email: string, role: string, disabled: boolean,
 *            friendCode: string, createdAt: string,
 *            friends: Array<{id: string, username: string}>,
 *            settings: {theme: string, useLocation: boolean}}}
 */
function selfUser(user, friends) {
    const result = {
        id: String(user._id),
        username: user.username,
        email: user.email,
        role: user.role,
        disabled: user.disabled,
        friendCode: user.friendCode || '',
        createdAt: user.createdAt.toISOString(),
        friends: [],
        settings: {
            theme: user.settings ? user.settings.theme : 'auto',
            useLocation: user.settings ? user.settings.useLocation : true
        }
    };
    if (friends && friends.length) {
        result.friends = friends.map(f => publicUser(f));
    }
    return result;
}

/**
 * Serialize a user document to the AdminUser shape (admin page listing).
 * @param {import('mongoose').Document} user - The user document.
 * @returns {{id: string, username: string, email: string, role: string, disabled: boolean, createdAt: string}}
 */
function adminUser(user) {
    return {
        id: String(user._id),
        username: user.username,
        email: user.email,
        role: user.role,
        disabled: user.disabled,
        createdAt: user.createdAt.toISOString()
    };
}

/**
 * Serialize a huddle document to the Huddle JSON shape.
 * Takes an ID-to-username map so names travel alongside IDs.
 * @param {import('mongoose').Document} huddle - The huddle document.
 * @param {Object<string, string>} [names] - Map of userId to username.
 * @returns {{id: string, name: string, description: string, location: string, status: string,
 *            code: string, owner: string, participants: string[], pendingInvites: string[],
 *            selectedDates: string[], startDate: string|null, endDate: string|null, createdAt: string,
 *            memberNames: Object<string, string>, geo: object|null}}
 */
function huddleJson(huddle, names) {
    names = names || {};
    const memberNames = {};
    if (huddle.owner) {
        memberNames[String(huddle.owner)] = names[String(huddle.owner)] || '';
    }
    (huddle.participants || []).forEach(id => {
        const key = String(id);
        memberNames[key] = names[key] || '';
    });
    (huddle.pendingInvites || []).forEach(id => {
        const key = String(id);
        memberNames[key] = names[key] || '';
    });
    return {
        id: String(huddle._id),
        name: huddle.name,
        description: huddle.description,
        location: huddle.location,
        status: huddle.status,
        code: huddle.code,
        owner: String(huddle.owner),
        participants: (huddle.participants || []).map(id => String(id)),
        pendingInvites: (huddle.pendingInvites || []).map(id => String(id)),
        selectedDates: huddle.selectedDates || [],
        startDate: huddle.startDate || null,
        endDate: huddle.endDate || null,
        createdAt: huddle.createdAt.toISOString(),
        memberNames,
        geo: huddle.geo || null
    };
}

/**
 * Serialize a message document to the Message JSON shape.
 * @param {import('mongoose').Document} message - The message document.
 * @param {string|null} [senderName] - The sender's username, resolved by the caller.
 * @returns {{id: string, huddle: string, type: string, sender: string|null,
 *            senderName: string|null, text: string, sentAt: string}}
 */
function messageJson(message, senderName) {
    return {
        id: String(message._id),
        huddle: String(message.huddle),
        type: message.type,
        sender: message.sender ? String(message.sender) : null,
        senderName: senderName || null,
        text: message.text,
        sentAt: message.sentAt.toISOString()
    };
}

/**
 * Serialize an invitation document to the Invitation JSON shape.
 * @param {import('mongoose').Document} invitation - The invitation document.
 * @param {string} [huddleName] - The huddle's name, resolved by the caller.
 * @returns {{id: string, huddle: {id: string, name: string}, from: {id: string, username: string},
 *            to: string, status: string, createdAt: string}}
 */
function invitationJson(invitation, huddleName) {
    return {
        id: String(invitation._id),
        huddle: {
            id: String(invitation.huddle),
            name: huddleName || ''
        },
        from: publicUser(invitation.from),
        to: String(invitation.to),
        status: invitation.status,
        createdAt: invitation.createdAt.toISOString()
    };
}

/**
 * Serialize a schedule document to the Schedule JSON shape.
 * @param {import('mongoose').Document} schedule - The schedule document.
 * @returns {{user: string, entries: Array<{date: string, start: string, end: string, label: string}>}}
 */
function scheduleJson(schedule) {
    return {
        user: String(schedule.user),
        entries: (schedule.entries || []).map(entry => ({
            date: entry.date,
            start: entry.start || '',
            end: entry.end || '',
            label: entry.label || 'free'
        }))
    };
}

module.exports = {
    publicUser,
    selfUser,
    adminUser,
    huddleJson,
    messageJson,
    invitationJson,
    scheduleJson
};

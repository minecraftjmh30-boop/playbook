const mongoose = require('mongoose');
const Huddle = require('../models/Huddle');
const { badRequest, notFound, forbidden } = require('../httpError');

/**
 * Load a huddle by ID, returning 400 for a bad ID and 404 if not found.
 * @param {string} id - The huddle ID string.
 * @returns {Promise<import('mongoose').Document>} The huddle document.
 * @throws {import('../httpError').HttpError} 400 for invalid ID, 404 if not found.
 */
async function loadHuddle(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw badRequest('Invalid huddle ID');
    }
    const huddle = await Huddle.findById(id);
    if (!huddle) {
        throw notFound('Huddle not found');
    }
    return huddle;
}

/**
 * Assert that the given user is a member of the huddle (participant or owner).
 * @param {import('mongoose').Document} huddle - The huddle document.
 * @param {import('mongoose').Document} user - The current user document (req.user).
 * @throws {import('../httpError').HttpError} 403 if the user is not a member.
 */
function assertMember(huddle, user) {
    const userId = user._id.toString();
    const isOwner = huddle.owner.toString() === userId;
    const isParticipant = (huddle.participants || []).some(
        (p) => p.toString() === userId
    );
    if (!isOwner && !isParticipant) {
        throw forbidden('You are not a member of this huddle');
    }
}

/**
 * Assert that the given user is the owner of the huddle.
 * @param {import('mongoose').Document} huddle - The huddle document.
 * @param {import('mongoose').Document} user - The current user document (req.user).
 * @throws {import('../httpError').HttpError} 403 if the user is not the owner.
 */
function assertOwner(huddle, user) {
    if (huddle.owner.toString() !== user._id.toString()) {
        throw forbidden('Only the owner can perform this action');
    }
}

module.exports = { loadHuddle, assertMember, assertOwner };

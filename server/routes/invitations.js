const express = require('express');
const Huddle = require('../models/Huddle');
const Invitation = require('../models/Invitation');
const { huddleJson, publicUser } = require('../serializers');
const { isObjectId } = require('../validate');
const { badRequest, notFound, forbidden, conflict } = require('../httpError');
const { namesFor, collectUserIds } = require('../services/names');
const { postSystem } = require('../services/systemMessage');

const router = express.Router();

/**
 * GET /invitations — List pending invitations addressed to the current user.
 * Returns invitations newest first, with huddle name and sender populated.
 */
router.get('/', async (req, res) => {
    const userId = req.user._id.toString();

    const invitations = await Invitation.find({ to: userId, status: 'pending' })
        .sort({ createdAt: -1 })
        .populate('from', '_id username');

    // Collect huddle IDs to fetch names in a single query
    const huddleIds = invitations.map((inv) => inv.huddle.toString());
    const huddles = huddleIds.length
        ? await Huddle.find({ _id: { $in: huddleIds } }).select('_id name')
        : [];
    const huddleNameMap = {};
    for (const h of huddles) {
        huddleNameMap[String(h._id)] = h.name;
    }

    const result = invitations.map((inv) => {
        const huddleName = huddleNameMap[String(inv.huddle)] || '';
        return {
            id: String(inv._id),
            huddle: {
                id: String(inv.huddle),
                name: huddleName
            },
            from: publicUser(inv.from),
            to: String(inv.to),
            status: inv.status,
            createdAt: inv.createdAt.toISOString()
        };
    });

    res.json({ invitations: result });
});

/**
 * POST /invitations/:id/accept — Accept a pending invitation.
 * Only the recipient can accept. Adds them as a participant, removes from pendingInvites,
 * marks the invitation as accepted, and posts a "joined" system message.
 * Returns { huddle }.
 */
router.post('/:id/accept', async (req, res) => {
    if (!isObjectId(req.params.id)) {
        throw badRequest('Invalid invitation ID');
    }

    const invitation = await Invitation.findById(req.params.id);
    if (!invitation) {
        throw notFound('Invitation not found');
    }

    const userId = req.user._id.toString();

    // Only the recipient can accept
    if (invitation.to.toString() !== userId) {
        throw forbidden('This invitation is not for you');
    }

    // Must still be pending
    if (invitation.status !== 'pending') {
        throw conflict('Invitation is no longer pending');
    }

    const huddleIdStr = invitation.huddle.toString();

    // Update invitation status
    await Invitation.findByIdAndUpdate(invitation._id, {
        $set: { status: 'accepted' }
    });

    // Add to participants, remove from pendingInvites
    await Huddle.findByIdAndUpdate(huddleIdStr, {
        $addToSet: { participants: userId },
        $pull: { pendingInvites: userId }
    });

    // Post system message
    const userName = req.user.username;
    await postSystem(huddleIdStr, `${userName} joined the huddle.`);

    // Reload and return the huddle
    const updatedHuddle = await Huddle.findById(huddleIdStr);
    if (!updatedHuddle) {
        throw notFound('Huddle not found');
    }
    const allIds = collectUserIds([updatedHuddle]);
    const names = await namesFor(allIds);
    res.json({ huddle: huddleJson(updatedHuddle, names) });
});

/**
 * POST /invitations/:id/decline — Decline a pending invitation.
 * Only the recipient can decline. Removes from pendingInvites and marks the invitation as declined.
 * Returns 204.
 */
router.post('/:id/decline', async (req, res) => {
    if (!isObjectId(req.params.id)) {
        throw badRequest('Invalid invitation ID');
    }

    const invitation = await Invitation.findById(req.params.id);
    if (!invitation) {
        throw notFound('Invitation not found');
    }

    const userId = req.user._id.toString();

    // Only the recipient can decline
    if (invitation.to.toString() !== userId) {
        throw forbidden('This invitation is not for you');
    }

    // Must still be pending
    if (invitation.status !== 'pending') {
        throw conflict('Invitation is no longer pending');
    }

    const huddleIdStr = invitation.huddle.toString();

    // Update invitation status
    await Invitation.findByIdAndUpdate(invitation._id, {
        $set: { status: 'declined' }
    });

    // Remove from pendingInvites
    await Huddle.findByIdAndUpdate(huddleIdStr, {
        $pull: { pendingInvites: userId }
    });

    res.status(204).send();
});

module.exports = router;

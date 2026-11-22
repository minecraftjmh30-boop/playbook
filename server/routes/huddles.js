const express = require('express');
const mongoose = require('mongoose');
const Huddle = require('../models/Huddle');
const Message = require('../models/Message');
const Invitation = require('../models/Invitation');
const User = require('../models/User');
const { huddleJson } = require('../serializers');
const { cleanText, asString, isObjectId } = require('../validate');
const { badRequest, notFound, forbidden, conflict } = require('../httpError');
const { loadHuddle, assertMember, assertOwner } = require('../services/huddleAccess');
const { namesFor, collectUserIds } = require('../services/names');
const { postSystem } = require('../services/systemMessage');

const router = express.Router();

// Message routes (list, send, delete) — mounted before /:id so /join is not shadowed
const messagesRouter = require('./messages');

/**
 * GET /huddles — List huddles where the current user is a participant.
 * Returns the huddles array with member names resolved.
 */
router.get('/', async (req, res) => {
    const userId = req.user._id;
    const huddles = await Huddle.find({ participants: userId });
    const userIds = collectUserIds(huddles);
    const names = await namesFor(userIds);
    const result = huddles.map((h) => huddleJson(h, names));
    res.json({ huddles: result });
});

/**
 * POST /huddles — Create a new huddle.
 * Owner and participants are set from req.user; code is generated on the server.
 * Validates name, description, location, startDate, endDate.
 */
router.post('/', async (req, res) => {
    const name = cleanText(req.body.name, { max: 60 });
    if (!name || name.length < 3) {
        throw badRequest('Huddle name must be between 3 and 60 characters', { name: 'Name is required (3-60 characters)' });
    }
    const description = cleanText(req.body.description, { max: 500 }) || '';
    const location = asString(req.body.location, { max: 120 }) || 'Virtual';
    const startDate = asString(req.body.startDate);
    const endDate = asString(req.body.endDate);

    if (startDate && endDate && endDate < startDate) {
        throw badRequest('End date cannot be before start date', { endDate: 'End date must be on or after start date' });
    }

    const code = await Huddle.generateCode();
    const userId = req.user._id;

    const huddle = await Huddle.create({
        name,
        description,
        location,
        code,
        owner: userId,
        participants: [userId],
        pendingInvites: [],
        selectedDates: [],
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        status: 'Planning'
    });

    const names = await namesFor([String(userId)]);
    res.status(201).json({ huddle: huddleJson(huddle, names) });
});

/**
 * GET /huddles/join — Join a huddle by code.
 * Must be declared before /:id routes.
 * Returns { huddle, joined } where joined is true only if the user was not already a member.
 */
router.post('/join', async (req, res) => {
    const code = asString(req.body.code);
    if (!code) {
        throw badRequest('Join code is required', { code: 'Code is required' });
    }

    const huddle = await Huddle.findOne({ code: code.toUpperCase() });
    if (!huddle) {
        throw notFound('Huddle not found with that code');
    }

    const userId = req.user._id;
    const userIdStr = userId.toString();
    const huddleIdStr = huddle._id.toString();

    // Check if already a member
    const wasMember =
        huddle.owner.toString() === userIdStr ||
        (huddle.participants || []).some((p) => p.toString() === userIdStr);

    let joined = false;

    if (!wasMember) {
        // Add to participants, remove from pendingInvites
        await Huddle.findByIdAndUpdate(huddle._id, {
            $addToSet: { participants: userId },
            $pull: { pendingInvites: userId }
        });

        // Mark any pending invitation for this user as accepted
        await Invitation.updateMany(
            { huddle: huddle._id, to: userId, status: 'pending' },
            { $set: { status: 'accepted' } }
        );

        // Post system message
        const userName = req.user.username;
        await postSystem(huddleIdStr, `${userName} joined the huddle.`);
        joined = true;
    }

    // Reload to get updated data
    const updatedHuddle = await Huddle.findById(huddle._id);
    const allIds = collectUserIds([updatedHuddle]);
    const names = await namesFor(allIds);
    res.json({ huddle: huddleJson(updatedHuddle, names), joined });
});

// Mount messages sub-router — inherits :id from the parent path
router.use('/:id/messages', messagesRouter);

/**
 * GET /huddles/:id/schedules — Get schedules for huddle participants and pending invitees.
 * Members only. Returns { [userId]: entries[] } keyed by user ID.
 */
router.get('/:id/schedules', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertMember(huddle, req.user);

    // Collect all participant and pending invitee IDs
    const userIds = new Set();
    if (huddle.owner) userIds.add(huddle.owner.toString());
    (huddle.participants || []).forEach((p) => userIds.add(p.toString()));
    (huddle.pendingInvites || []).forEach((p) => userIds.add(p.toString()));

    // Fetch schedules for all these users
    const Schedule = require('../models/Schedule');
    const schedules = await Schedule.find({ user: { $in: Array.from(userIds) } });

    // Build the result object keyed by user ID
    const result = {};
    for (const schedule of schedules) {
        result[schedule.user.toString()] = schedule.entries || [];
    }

    res.json(result);
});

/**
 * GET /huddles/:id — Get a single huddle by ID. Members only.
 */
router.get('/:id', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertMember(huddle, req.user);

    const allIds = collectUserIds([huddle]);
    const names = await namesFor(allIds);
    res.json({ huddle: huddleJson(huddle, names) });
});

/**
 * PUT /huddles/:id — Update a huddle. Owner only.
 * Writable: name, description, location, startDate, endDate, selectedDates.
 * Diff selectedDates and post system messages for added/removed dates.
 */
router.put('/:id', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertOwner(huddle, req.user);

    const name = cleanText(req.body.name, { max: 60 });
    if (name !== null && name.length < 3) {
        throw badRequest('Huddle name must be at least 3 characters', { name: 'Name must be 3-60 characters' });
    }

    const description = cleanText(req.body.description, { max: 500 });
    const location = asString(req.body.location, { max: 120 });
    const startDate = asString(req.body.startDate);
    const endDate = asString(req.body.endDate);

    if (startDate && endDate && endDate < startDate) {
        throw badRequest('End date cannot be before start date', { endDate: 'End date must be on or after start date' });
    }

    const update = {};
    if (name !== null) update.name = name;
    if (description !== null) update.description = description;
    if (location !== null) update.location = location;
    if (startDate !== null) update.startDate = startDate;
    if (endDate !== null) update.endDate = endDate;

    // Handle selectedDates diff
    let newSelectedDates = req.body.selectedDates;
    if (Array.isArray(newSelectedDates)) {
        // Validate each date key
        const validDates = newSelectedDates.filter((d) => typeof d === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(d));
        if (validDates.length !== newSelectedDates.length) {
            throw badRequest('Invalid date format in selectedDates', { selectedDates: 'Each date must be in YYYY-M-D format' });
        }
        update.selectedDates = validDates;

        // Post system messages for date changes
        const oldDates = new Set(huddle.selectedDates || []);
        const newDates = new Set(validDates);
        const userName = req.user.username;

        // Added dates
        for (const d of newDates) {
            if (!oldDates.has(d)) {
                await postSystem(
                    huddle._id.toString(),
                    `${userName} selected ${d} as a planned date.`
                );
            }
        }
        // Removed dates
        for (const d of oldDates) {
            if (!newDates.has(d)) {
                await postSystem(
                    huddle._id.toString(),
                    `${userName} removed ${d} from the planned dates.`
                );
            }
        }
    }

    await Huddle.findByIdAndUpdate(huddle._id, { $set: update });
    const updatedHuddle = await Huddle.findById(huddle._id);
    const allIds = collectUserIds([updatedHuddle]);
    const names = await namesFor(allIds);
    res.json({ huddle: huddleJson(updatedHuddle, names) });
});

/**
 * DELETE /huddles/:id — Delete a huddle. Owner only.
 * Also deletes the huddle's messages and invitations.
 */
router.delete('/:id', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertOwner(huddle, req.user);

    const huddleId = huddle._id;

    // Delete associated messages and invitations
    await Message.deleteMany({ huddle: huddleId });
    await Invitation.deleteMany({ huddle: huddleId });

    // Delete the huddle
    await Huddle.findByIdAndDelete(huddleId);

    res.status(204).send();
});

/**
 * POST /huddles/:id/invite — Invite a friend to join the huddle. Owner only.
 * The target must be in the owner's friends list. Already a participant or already pending → 409.
 * Creates an Invitation, adds to pendingInvites, and posts a system message.
 * Returns { huddle }.
 */
router.post('/:id/invite', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertOwner(huddle, req.user);

    const userId = asString(req.body.userId);
    if (!userId || !isObjectId(userId)) {
        throw badRequest('Invalid user ID', { userId: 'User ID is required' });
    }

    const huddleIdStr = huddle._id.toString();
    const ownerIdStr = huddle.owner.toString();

    // Owner cannot invite themself
    if (userId === ownerIdStr) {
        throw badRequest('You cannot invite yourself', { userId: 'Cannot invite yourself' });
    }

    // Check that the target is in the owner's friends list
    const owner = await User.findById(ownerIdStr).select('friends');
    if (!owner) {
        throw notFound('Owner not found');
    }
    const isFriend = (owner.friends || []).some((f) => f.toString() === userId);
    if (!isFriend) {
        throw forbidden('You can only invite friends', { userId: 'User must be in your friends list' });
    }

    // Check if already a participant
    const isParticipant = (huddle.participants || []).some((p) => p.toString() === userId);
    if (isParticipant) {
        throw conflict('User is already a participant', { userId: 'User is already a member' });
    }

    // Check if already pending
    const isPending = (huddle.pendingInvites || []).some((p) => p.toString() === userId);
    if (isPending) {
        throw conflict('Invitation is already pending', { userId: 'Invitation already sent' });
    }

    // Check for existing pending invitation
    const existingInvitation = await Invitation.findOne({ huddle: huddleIdStr, to: userId, status: 'pending' });
    if (existingInvitation) {
        throw conflict('Invitation is already pending', { userId: 'Invitation already sent' });
    }

    // Create the invitation
    await Invitation.create({
        huddle: huddleIdStr,
        from: ownerIdStr,
        to: userId,
        status: 'pending'
    });

    // Add to pendingInvites
    await Huddle.findByIdAndUpdate(huddle._id, {
        $addToSet: { pendingInvites: userId }
    });

    // Post system message
    const ownerName = req.user.username;
    const targetNames = await namesFor([userId]);
    const targetName = targetNames[userId] || userId;
    await postSystem(huddleIdStr, `${ownerName} invited ${targetName} to the huddle.`);

    // Reload and return
    const updatedHuddle = await Huddle.findById(huddle._id);
    const allIds = collectUserIds([updatedHuddle]);
    const names = await namesFor(allIds);
    res.json({ huddle: huddleJson(updatedHuddle, names) });
});

/**
 * DELETE /huddles/:id/participants/:userId — Remove a participant or leave the huddle.
 * Owner can remove anyone except themself. A member can remove themself (leave).
 * Also clears a pending invite for that user.
 * Returns { huddle } for the owner, 204 for someone who has just left.
 */
router.delete('/:id/participants/:userId', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    const callerId = req.user._id.toString();
    const targetId = req.params.userId;

    if (!isObjectId(targetId)) {
        throw badRequest('Invalid user ID');
    }

    const ownerIdStr = huddle.owner.toString();
    const huddleIdStr = huddle._id.toString();

    // Owner cannot remove themself
    if (callerId === ownerIdStr && targetId === callerId) {
        throw badRequest('The owner cannot remove themself from the huddle');
    }

    // Non-owner can only remove themself (leave)
    const isOwner = callerId === ownerIdStr;
    const isRemovingSelf = targetId === callerId;

    if (!isOwner && !isRemovingSelf) {
        throw forbidden('You can only remove yourself');
    }

    // If not owner, check that the caller is a member
    if (!isOwner) {
        assertMember(huddle, req.user);
    }

    // Check that target is actually a participant or pending
    const isParticipant = (huddle.participants || []).some((p) => p.toString() === targetId);
    const isPending = (huddle.pendingInvites || []).some((p) => p.toString() === targetId);

    if (!isParticipant && !isPending) {
        throw notFound('User is not a participant or pending invitee');
    }

    // Remove from participants and pendingInvites
    await Huddle.findByIdAndUpdate(huddle._id, {
        $pull: { participants: targetId, pendingInvites: targetId }
    });

    // Update any pending invitation for this user
    await Invitation.updateMany(
        { huddle: huddleIdStr, to: targetId, status: 'pending' },
        { $set: { status: 'declined' } }
    );

    // Post system message
    const callerName = req.user.username;
    const targetNames = await namesFor([targetId]);
    const targetName = targetNames[targetId] || targetId;

    if (isRemovingSelf) {
        await postSystem(huddleIdStr, `${callerName} left the huddle.`);
    } else {
        await postSystem(huddleIdStr, `${targetName} was removed from the huddle by ${callerName}.`);
    }

    // If the caller left, return 204 (they can no longer read the huddle)
    if (isRemovingSelf) {
        res.status(204).send();
        return;
    }

    // Owner removed someone — return the updated huddle
    const updatedHuddle = await Huddle.findById(huddle._id);
    const allIds = collectUserIds([updatedHuddle]);
    const names = await namesFor(allIds);
    res.json({ huddle: huddleJson(updatedHuddle, names) });
});

module.exports = router;

const express = require('express');
const mongoose = require('mongoose');
const Huddle = require('../models/Huddle');
const Message = require('../models/Message');
const Invitation = require('../models/Invitation');
const { huddleJson } = require('../serializers');
const { cleanText, asString, isObjectId } = require('../validate');
const { badRequest, notFound } = require('../httpError');
const { loadHuddle, assertMember, assertOwner } = require('../services/huddleAccess');
const { namesFor, collectUserIds } = require('../services/names');
const { postSystem } = require('../services/systemMessage');

const router = express.Router();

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

module.exports = router;

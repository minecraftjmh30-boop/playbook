const express = require('express');
const Schedule = require('../models/Schedule');
const { isDateKey, isTime, asString } = require('../validate');
const { badRequest } = require('../httpError');

const router = express.Router();

/**
 * GET /schedule — Get the current user's schedule.
 * Returns an empty entries array if the user has no schedule document.
 */
router.get('/', async (req, res) => {
    const schedule = await Schedule.findOne({ user: req.user._id });
    if (!schedule) {
        return res.json({ entries: [] });
    }
    res.json({ entries: schedule.entries || [] });
});

/**
 * PUT /schedule — Save the current user's schedule.
 * Validates every entry and upserts the document atomically.
 * Body: { entries: [{ date, start, end, label }] }
 */
router.put('/', async (req, res) => {
    const entries = req.body.entries;

    // Must be an array
    if (!Array.isArray(entries)) {
        throw badRequest('Entries must be an array', { entries: 'Expected an array of entries' });
    }

    // At most 400 entries
    if (entries.length > 400) {
        throw badRequest('Too many entries (max 400)', { entries: 'Maximum 400 entries allowed' });
    }

    // Validate each entry and collect date keys for uniqueness check
    const seenDates = new Set();
    const validatedEntries = entries.map((entry, index) => {
        const date = asString(entry.date);
        if (!date || !isDateKey(date)) {
            throw badRequest(`Entry ${index}: invalid date`, {
                [`entries[${index}].date`]: 'Date must be in YYYY-M-D format'
            });
        }

        // Check for duplicate dates
        if (seenDates.has(date)) {
            throw badRequest(`Entry ${index}: duplicate date "${date}"`, {
                [`entries[${index}].date`]: 'Each date must appear only once'
            });
        }
        seenDates.add(date);

        const start = asString(entry.start) || '';
        if (start !== '' && !isTime(start)) {
            throw badRequest(`Entry ${index}: invalid start time`, {
                [`entries[${index}].start`]: 'Start time must be in HH:MM format'
            });
        }

        const end = asString(entry.end) || '';
        if (end !== '' && !isTime(end)) {
            throw badRequest(`Entry ${index}: invalid end time`, {
                [`entries[${index}].end`]: 'End time must be in HH:MM format'
            });
        }

        const label = asString(entry.label);
        if (label !== 'free' && label !== 'busy') {
            throw badRequest(`Entry ${index}: invalid label`, {
                [`entries[${index}].label`]: 'Label must be "free" or "busy"'
            });
        }

        return { date, start, end, label: label || 'free' };
    });

    // Upsert the schedule document
    const schedule = await Schedule.findOneAndUpdate(
        { user: req.user._id },
        { $set: { entries: validatedEntries } },
        { upsert: true, new: true }
    );

    res.json({ entries: schedule.entries });
});

module.exports = router;

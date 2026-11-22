const express = require('express');
const Message = require('../models/Message');
const { messageJson } = require('../serializers');
const { cleanText, isObjectId } = require('../validate');
const { badRequest, notFound, forbidden } = require('../httpError');
const { loadHuddle, assertMember } = require('../services/huddleAccess');
const { namesFor } = require('../services/names');
const leoProfanity = require('leo-profanity');

const router = express.Router();

/**
 * GET /huddles/:id/messages — List messages for a huddle. Members only.
 * Supports polling via ?after= (ISO date) and paging back via ?before= with ?limit=.
 * Returns messages in ascending order. senderName is resolved at read time.
 */
router.get('/', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertMember(huddle, req.user);

    const huddleId = huddle._id.toString();
    const query = { huddle: huddleId };

    let limit = 50;
    if (req.query.limit) {
        limit = Math.min(Math.max(parseInt(req.query.limit, 10), 1), 100);
    }

    let messages;

    // Polling mode: return messages newer than ?after=, ascending
    if (req.query.after) {
        const afterDate = new Date(req.query.after);
        if (isNaN(afterDate.getTime())) {
            throw badRequest('Invalid after parameter', { after: 'Must be a valid ISO date' });
        }
        messages = await Message.find({ ...query, sentAt: { $gt: afterDate } })
            .sort({ sentAt: 1 });
    }
    // Paging back mode: return newest ?limit= messages before ?before=, then reverse to ascending
    else if (req.query.before) {
        const beforeDate = new Date(req.query.before);
        if (isNaN(beforeDate.getTime())) {
            throw badRequest('Invalid before parameter', { before: 'Must be a valid ISO date' });
        }
        messages = await Message.find({ ...query, sentAt: { $lt: beforeDate } })
            .sort({ sentAt: -1 })
            .limit(limit);
        messages.reverse();
    }
    // Default: return newest ?limit= messages, ascending
    else {
        messages = await Message.find(query)
            .sort({ sentAt: -1 })
            .limit(limit);
        messages.reverse();
    }

    // Resolve sender names for chat messages
    const senderIds = [];
    for (const msg of messages) {
        if (msg.sender) {
            senderIds.push(String(msg.sender));
        }
    }
    const names = senderIds.length ? await namesFor(senderIds) : {};

    const result = messages.map((msg) => {
        const senderName = msg.sender ? names[String(msg.sender)] || null : null;
        return messageJson(msg, senderName);
    });

    res.json({ messages: result });
});

/**
 * POST /huddles/:id/messages — Send a chat message. Members only.
 * Validates text, strips HTML, and filters profanity. Returns 201 { message }.
 */
router.post('/', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);
    assertMember(huddle, req.user);

    let text = cleanText(req.body.text, { max: 1000 });
    if (!text || text.length < 1) {
        throw badRequest('Message text is required', { text: 'Message cannot be empty' });
    }

    // Filter profanity
    text = leoProfanity.clean(text);
    if (!text || text.length < 1) {
        throw badRequest('Message contains only filtered words', { text: 'Message cannot be empty' });
    }

    const message = await Message.create({
        huddle: huddle._id,
        type: 'chat',
        sender: req.user._id,
        text
    });

    const names = await namesFor([String(req.user._id)]);
    const senderName = names[String(req.user._id)] || null;
    res.status(201).json({ message: messageJson(message, senderName) });
});

/**
 * DELETE /huddles/:id/messages/:messageId — Delete a chat message.
 * Only the author or the huddle owner may delete. System messages cannot be deleted.
 * The message must belong to the huddle in the URL.
 */
router.delete('/:messageId', async (req, res) => {
    const huddle = await loadHuddle(req.params.id);

    const messageId = req.params.messageId;
    if (!isObjectId(messageId)) {
        throw badRequest('Invalid message ID');
    }

    const message = await Message.findById(messageId);
    if (!message) {
        throw notFound('Message not found');
    }

    // Message must belong to this huddle
    if (message.huddle.toString() !== huddle._id.toString()) {
        throw notFound('Message not found in this huddle');
    }

    // Only chat messages can be deleted
    if (message.type !== 'chat') {
        throw forbidden('System messages cannot be deleted');
    }

    // Only the author or the huddle owner can delete
    const callerId = req.user._id.toString();
    const ownerId = huddle.owner.toString();
    const isOwner = callerId === ownerId;
    const isAuthor = message.sender && message.sender.toString() === callerId;

    if (!isOwner && !isAuthor) {
        throw forbidden('You can only delete your own messages');
    }

    await Message.findByIdAndDelete(message._id);
    res.status(204).send();
});

module.exports = router;

const Message = require('../models/Message');

/**
 * Post a system message to a huddle's chat.
 * @param {string} huddleId - The huddle's MongoDB ObjectId string.
 * @param {string} text - The system message text (e.g., "X joined the huddle.").
 * @returns {Promise<import('mongoose').Document>} The created message document.
 */
async function postSystem(huddleId, text) {
    return await Message.create({
        huddle: huddleId,
        type: 'system',
        text: text,
        sentAt: new Date()
    });
}

module.exports = { postSystem };

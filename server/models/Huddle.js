const mongoose = require('mongoose');
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CODE_LENGTH = 5;

/**
 * Generate a random 5-character uppercase huddle join code.
 * Retries on duplicate.
 * @returns {Promise<string>} A unique huddle code.
 */
async function generateCode() {
    let code;
    let attempts = 0;
    do {
        code = '';
        for (let i = 0; i < CODE_LENGTH; i++) {
            code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
        }
        attempts++;
        if (attempts > 10) {
            throw new Error('Too many attempts to generate a unique huddle code');
        }
    } while (await Huddle.findOne({ code }));
    return code;
}

const huddleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            minlength: 3,
            maxlength: 60
        },
        description: {
            type: String,
            maxlength: 500,
            default: ''
        },
        location: {
            type: String,
            maxlength: 120,
            default: 'Virtual'
        },
        status: {
            type: String,
            enum: ['Planning', 'Online', 'Completed'],
            default: 'Planning'
        },
        code: {
            type: String,
            unique: true,
            index: true
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        participants: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        pendingInvites: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        selectedDates: [{
            type: String
        }],
        startDate: {
            type: String
        },
        endDate: {
            type: String
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: false
    }
);

huddleSchema.statics.generateCode = generateCode;

const Huddle = mongoose.model('Huddle', huddleSchema);

module.exports = Huddle;

const mongoose = require('mongoose');
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_LENGTH = 6;

/**
 * Generate a random friend code using an alphabet without look-alike characters (I, 1, O, 0).
 * Retries on duplicate.
 * @returns {Promise<string>} A unique friend code.
 */
async function generateFriendCode() {
    let code;
    let attempts = 0;
    do {
        code = '';
        for (let i = 0; i < FRIEND_CODE_LENGTH; i++) {
            code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
        }
        attempts++;
        if (attempts > 10) {
            throw new Error('Too many attempts to generate a unique friend code');
        }
    } while (await User.findOne({ friendCode: code }));
    return code;
}

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            minlength: 3,
            maxlength: 24,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        passwordHash: {
            type: String,
            select: false
        },
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user'
        },
        disabled: {
            type: Boolean,
            default: false
        },
        friendCode: {
            type: String,
            unique: true,
            sparse: true
        },
        friends: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        settings: {
            theme: {
                type: String,
                enum: ['auto', 'light', 'dark'],
                default: 'auto'
            },
            useLocation: {
                type: Boolean,
                default: true
            }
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

userSchema.statics.generateFriendCode = generateFriendCode;

const User = mongoose.model('User', userSchema);

module.exports = User;

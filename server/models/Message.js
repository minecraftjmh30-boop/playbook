const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        huddle: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Huddle',
            required: true
        },
        type: {
            type: String,
            enum: ['chat', 'system'],
            required: true
        },
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        text: {
            type: String,
            required: true,
            minlength: 1,
            maxlength: 1000
        },
        sentAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: false
    }
);

messageSchema.index({ huddle: 1, sentAt: 1 });

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;

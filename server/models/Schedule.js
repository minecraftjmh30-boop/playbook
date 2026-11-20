const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true
        },
        entries: [
            {
                _id: false,
                date: {
                    type: String,
                    required: true
                },
                start: {
                    type: String,
                    default: ''
                },
                end: {
                    type: String,
                    default: ''
                },
                label: {
                    type: String,
                    enum: ['free', 'busy'],
                    default: 'free'
                }
            }
        ]
    },
    {
        timestamps: false
    }
);

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;

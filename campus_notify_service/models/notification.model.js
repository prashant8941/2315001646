const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    studentId: {
        type: String,
        required: true,
        index: true // Query optimization ke liye mandatory index
    },
    type: {
        type: String,
        required: true,
        enum: ['Event', 'Result', 'Placement'] // Schema level validation
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    message: {
        type: String,
        required: true
    },
    isRead: {
        type: Boolean,
        default: false,
        required: true
    }
}, {
    timestamps: true // Yeh automatically 'createdAt' aur 'updatedAt' fields add kar dega
});

// Optimization for specific queries
NotificationSchema.index({ studentId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
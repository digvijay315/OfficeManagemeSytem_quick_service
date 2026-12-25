const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    staff_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    title: String,
    description: String,
    date: String,
    problem: String,
    serviceCharge: { type: Number, default: 0 },
    status: { type: String, default: 'pending' },
    type: { type: String, default: 'regular' },
    comment: String,
    customer_name: String,
    customer_mobile: String,
    customer_address: String,
    customer_signature: String,
    customer_rating: { type: Number, default: 0 },
    images: [String],
    paymentAmount: { type: Number, default: 0 },
    paymentMode: { type: String, enum: ['cash', 'online', 'none'], default: 'none' },
    paymentSlipUrls: [String],
    serviceItems: [{
        itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'PredefinedTask' },
        title: String,
        category: String,
        rate: Number,
        unit: String,
        qty: { type: Number, default: 1 },
        total: Number
    }],
    rewardAmount: { type: Number, default: 0 },
    rewardSlipUrls: [String],
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    completionLocation: String
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;

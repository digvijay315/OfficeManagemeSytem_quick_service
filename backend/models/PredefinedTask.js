const mongoose = require('mongoose');

const predefinedTaskSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    itemType: { type: String, enum: ['task', 'rate'], default: 'task' },
    category: { type: String, default: 'General', trim: true },
    rate: { type: Number, default: 0, min: 0 },
    unit: { type: String, default: '', trim: true }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

const PredefinedTask = mongoose.model('PredefinedTask', predefinedTaskSchema);

module.exports = PredefinedTask;

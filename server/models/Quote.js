const mongoose = require('mongoose');

const quoteSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, minlength: 3, maxlength: 500 },
  author: { type: String, required: true, trim: true, maxlength: 100 },
  submittedBy: { type: String, trim: true, maxlength: 80, default: 'Anonymous' }
}, { timestamps: true });

module.exports = mongoose.model('Quote', quoteSchema);

const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  blogId: { type: Number, required: true }, // Referencing the numeric blog id
  text: { type: String, required: true, maxlength: 2000 },
  role: { type: String },
  username: { type: String, default: 'Anonymous' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Comment', commentSchema);

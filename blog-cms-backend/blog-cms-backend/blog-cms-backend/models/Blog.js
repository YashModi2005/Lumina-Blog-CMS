const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  author: { type: String, required: true },
  authorEmail: { type: String },
  category: { type: String, default: 'General' },
  content: { type: String },
  image: { type: String },
  status: { type: String, enum: ['published', 'pending', 'draft', 'rejected'], default: 'pending' },
  adminComment: { type: String, default: '' },
  likes: { type: [String], default: [] }, // Array of user emails
  createdAt: { type: Date, default: Date.now }
});

// Create separate models for each collection
const PublishedBlog = mongoose.model('PublishedBlog', blogSchema, 'published_blogs');
const PendingBlog = mongoose.model('PendingBlog', blogSchema, 'pending_blogs');
const DraftBlog = mongoose.model('DraftBlog', blogSchema, 'draft_blogs');
const RejectedBlog = mongoose.model('RejectedBlog', blogSchema, 'rejected_blogs');
const LegacyBlog = mongoose.model('LegacyBlog', blogSchema, 'blogs'); // Keep old collection accessible

module.exports = {
  PublishedBlog,
  PendingBlog,
  DraftBlog,
  RejectedBlog,
  LegacyBlog,
  blogSchema // Export schema if needed elsewhere
};


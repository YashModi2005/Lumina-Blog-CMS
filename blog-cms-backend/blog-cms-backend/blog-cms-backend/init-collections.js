const mongoose = require('mongoose');
require('dotenv').config();

const { PublishedBlog, PendingBlog, DraftBlog, RejectedBlog } = require('./models/Blog');

async function init() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected.');

    const models = [
      { name: 'published_blogs', model: PublishedBlog },
      { name: 'pending_blogs', model: PendingBlog },
      { name: 'draft_blogs', model: DraftBlog },
      { name: 'rejected_blogs', model: RejectedBlog }
    ];

    for (const item of models) {
      console.log(`Creating ${item.name}...`);
      // Insert a dummy document
      const doc = new item.model({
        id: 0,
        title: 'Initial setup',
        author: 'System',
        status: 'draft', // status doesn't strictly matter for creation
      });
      await doc.save();
      // Immediately delete it
      await item.model.deleteOne({ id: 0 });
      console.log(`✅ ${item.name} created.`);
    }

    console.log('\nAll collections initialized successfully! Please refresh MongoDB Compass.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

init();

const mongoose = require('mongoose');
require('dotenv').config();

const { PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog } = require('./models/Blog');

async function sync() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected.');

    const legacyBlogs = await LegacyBlog.find({});
    console.log(`Found ${legacyBlogs.length} blogs in the legacy collection.`);

    let syncedCount = 0;
    let skippedCount = 0;

    for (const blog of legacyBlogs) {
      const status = blog.status || 'pending';
      let Model;
      
      switch (status) {
        case 'published': Model = PublishedBlog; break;
        case 'pending': Model = PendingBlog; break;
        case 'draft': Model = DraftBlog; break;
        case 'rejected': Model = RejectedBlog; break;
        default: Model = PendingBlog;
      }

      // Check if already exists in target
      const exists = await Model.findOne({ id: blog.id });
      if (!exists) {
        const newBlog = new Model(blog.toObject());
        await newBlog.save();
        syncedCount++;
        console.log(`Synced: [${status}] ${blog.title}`);
      } else {
        skippedCount++;
      }
    }

    console.log(`\nSync Complete!`);
    console.log(`- Synced: ${syncedCount}`);
    console.log(`- Skipped (already exists): ${skippedCount}`);
    console.log(`\nPlease refresh MongoDB Compass to see the data in your new collections.`);
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during sync:', err.message);
    process.exit(1);
  }
}

sync();

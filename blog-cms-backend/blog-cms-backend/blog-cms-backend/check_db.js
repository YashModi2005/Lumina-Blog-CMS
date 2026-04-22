const mongoose = require('mongoose');
require('dotenv').config();

const { PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog } = require('./models/Blog');

async function checkPendingBlogs() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const models = [
            { name: 'Published', model: PublishedBlog },
            { name: 'Pending', model: PendingBlog },
            { name: 'Draft', model: DraftBlog },
            { name: 'Rejected', model: RejectedBlog },
            { name: 'Legacy', model: LegacyBlog }
        ];

        for (const m of models) {
            const count = await m.model.countDocuments({});
            console.log(`${m.name} collection has ${count} total blogs`);
            
            const blogs = await m.model.find({});
            blogs.forEach(b => {
                console.log(` - ID: ${b.id}, Status: ${b.status}, Title: "${b.title}", Author: ${b.authorEmail}`);
            });
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkPendingBlogs();

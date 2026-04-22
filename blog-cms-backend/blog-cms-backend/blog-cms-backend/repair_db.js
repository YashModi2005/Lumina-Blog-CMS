const mongoose = require('mongoose');
require('dotenv').config();

const { PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog } = require('./models/Blog');

const models = [
    { name: 'published', model: PublishedBlog },
    { name: 'pending', model: PendingBlog },
    { name: 'draft', model: DraftBlog },
    { name: 'rejected', model: RejectedBlog },
    { name: 'legacy', model: LegacyBlog }
];

async function finalRepair() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        for (const meta of models) {
            const blogs = await meta.model.find({});
            for (const blog of blogs) {
                const currentStatus = blog.status;
                const targetModelMeta = models.find(m => m.name === currentStatus);

                if (targetModelMeta && meta.name !== targetModelMeta.name) {
                    console.log(`Mismatch: Blog ID ${blog.id} ("${blog.title}") is in ${meta.name} but status is ${currentStatus}. Moving...`);
                    
                    const exists = await targetModelMeta.model.findOne({ id: blog.id });
                    if (!exists) {
                        const blogData = blog.toObject();
                        delete blogData._id;
                        delete blogData.__v;
                        const newBlog = new targetModelMeta.model(blogData);
                        await newBlog.save();
                        console.log(' ✅ Moved to correct collection.');
                    } else {
                        console.log(' ⚠ Already exists in target collection. Deleting from incorrect one.');
                    }

                    await meta.model.deleteOne({ _id: blog._id });
                }
            }
        }

        console.log('Cleanup finished.');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

finalRepair();

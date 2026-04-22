const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));


const { requireLogin, requireAdmin } = require('./rolegaurd');

const app = express();
const PORT = 3000;

/* ================= MIDDLEWARE ================= */

app.use(cors({
  origin: '*', // Allow all origins for dev
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-role', 'x-userid', 'x-email', 'x-username']
}));
app.use(express.json());

const { PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog } = require('./models/Blog');

// Helper to get the correct model based on status
function getModel(status) {
  switch (status) {
    case 'published': return PublishedBlog;
    case 'pending': return PendingBlog;
    case 'draft': return DraftBlog;
    case 'rejected': return RejectedBlog;
    default: return PublishedBlog;
  }
}

// Helper to move a blog from one collection to another
async function moveBlog(id, fromStatus, toStatus) {
  if (fromStatus === toStatus) return getModel(toStatus).findOne({ id });

  const FromModel = getModel(fromStatus);
  const ToModel = getModel(toStatus);

  const blogData = await FromModel.findOne({ id });
  if (!blogData) return null;

  // Create in new collection
  const newBlog = new ToModel(blogData.toObject());
  newBlog.status = toStatus;
  await newBlog.save();

  // Remove from old collection
  await FromModel.deleteOne({ id });
  return newBlog;
}

// Global helper to find a blog in ANY collection
async function findBlogAnywhere(id) {
  const models = [PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog];
  for (const Model of models) {
    const blog = await Model.findOne({ id });
    if (blog) return { blog, model: Model };
  }
  return null;
}
const Comment = require('./models/Comment');
const User = require('./models/User');

/* ================= AUTHOR BLOGS ================= */
app.get('/api/blogs/author/:email', requireLogin, async (req, res) => {
  try {
    const email = req.params.email;
    const userEmail = req.headers['x-email'];

    if (req.role !== 'admin' && email !== userEmail) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // Search across ALL collections for author's blogs (including legacy)
    const models = [PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog];
    let allAuthorBlogs = [];
    for (const Model of models) {
      const blogs = await Model.find({ authorEmail: email });
      allAuthorBlogs = allAuthorBlogs.concat(blogs);
    }

    res.json(allAuthorBlogs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================= RANDOM BLOG ================= */
app.get('/api/blogs/random', async (req, res) => {
  try {
    const count = await PublishedBlog.countDocuments();
    if (count === 0) {
      return res.status(404).json({ message: 'No published blogs found' });
    }
    const randomIndex = Math.floor(Math.random() * count);
    const randomBlogs = await PublishedBlog.find().skip(randomIndex).limit(1);
    const randomBlog = randomBlogs[0];
    res.json(randomBlog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Auth routes (register / login)
app.use('/api', require('./auth'));

/* ================= ROOT ================= */

app.get('/', (req, res) => {
  res.json({
    message: 'Blog CMS Backend is running',
    endpoints: {
      blogs: [
        'GET /blogs',
        'GET /blogs/:id',
        'POST /blogs (admin)',
        'PUT /blogs/:id (admin)',
        'DELETE /blogs/:id (admin)'
      ],
      comments: [
        'GET /comments/:blogId',
        'POST /comments (user/admin)'
      ]
    }
  });
});

/* ================= BLOG ROUTES ================= */

// PUBLIC — view all blogs
// app.get('/blogs', (req, res) => {
//   res.json(readJSON(BLOGS_FILE));
// });

// ✅ Server-Side Filtering & Sorting with Mongoose
async function getFilteredBlogs(query) {
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 5;
  const status = query.status || 'published';
  const author = query.author;
  const authorEmail = query.authorEmail;
  const search = query.search ? query.search.trim() : '';
  const category = query.category;
  const sortBy = query.sortBy || 'newest';

  let filter = {};

  // 1. Choose collection based on status
  const Model = getModel(status === 'all' ? 'published' : status);

  // 2. Filter by Author
  if (authorEmail) {
    filter.authorEmail = authorEmail;
  } else if (author) {
    filter.author = { $regex: author, $options: 'i' };
  }

  // 3. Filter by Category
  if (category && category !== 'All') {
    filter.category = category;
  }

  // 4. Search (Title, Author, Category)
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { author: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } }
    ];
  }

  // 5. Sorting
  let sort = {};
  sort.createdAt = sortBy === 'oldest' ? 1 : -1;

  const total = await Model.countDocuments(filter);
  const blogs = await Model.find(filter)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit);

  return {
    total,
    page,
    limit,
    data: blogs
  };
}

app.get('/blogs', async (req, res) => {
  try {
    const result = await getFilteredBlogs(req.query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================= ADMIN STATUS ROUTES ================= */

app.get('/api/admin/blogs/pending', requireAdmin, async (req, res) => {
  try {
    const query = { ...req.query, status: 'pending' };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/admin/blogs/published', requireAdmin, async (req, res) => {
  try {
    const query = { ...req.query, status: 'published' };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/admin/blogs/drafts', requireAdmin, async (req, res) => {
  try {
    const query = { ...req.query, status: 'draft' };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ Shortcut for manual verification
app.get('/status=:statusVal', async (req, res) => {
  try {
    const query = { ...req.query, status: req.params.statusVal };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUBLIC — view single blog
app.get('/blogs/:id', async (req, res) => {
  try {
    const result = await findBlogAnywhere(req.params.id);

    if (!result) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    res.json(result.blog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// USER / ADMIN — add blog
app.post('/blogs', requireLogin, async (req, res) => {
  try {
    if (!req.body.title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    let status = req.body.status || 'pending';

    // Security: Only admins can publish directly
    if (req.role !== 'admin') {
      if (status !== 'draft' && status !== 'pending') {
        status = 'pending';
      }
    } else {
      status = req.body.status || 'published';
    }

    const Model = getModel(status);
    const blog = new Model({
      id: Date.now(),
      title: req.body.title,
      author: req.body.author || 'Anonymous',
      authorEmail: req.body.authorEmail || '',
      category: req.body.category || 'General',
      content: req.body.content || '',
      image: req.body.image || '',
      status: status,
      createdAt: new Date().toISOString()
    });

    await blog.save();
    res.status(201).json(blog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// USER / ADMIN — update blog
app.put('/blogs/:id', requireLogin, async (req, res) => {
  try {
    const id = req.params.id;
    const userEmail = req.headers['x-email'];
    const userRole = req.role;

    // Search anywhere to find the current blog
    const searchResult = await findBlogAnywhere(id);
    if (!searchResult) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    const { blog, model: CurrentModel } = searchResult;

    // Admin can edit anything, Author can edit their own
    if (userRole !== 'admin' && blog.authorEmail !== userEmail) {
      return res.status(403).json({ message: 'You do not have permission to edit this blog' });
    }

    // Determine target status
    let requestedStatus = req.body.status || blog.status;
    let targetStatus = requestedStatus;

    if (userRole !== 'admin') {
      targetStatus = (requestedStatus === 'draft') ? 'draft' : 'pending';
    }

    // Store old status to check if move is needed
    const oldStatus = searchResult.blog.status;

    // Update fields (excluding system fields)
    const { status: _s, id: _i, authorEmail: _ae, ...otherFields } = req.body;
    
    if (targetStatus !== oldStatus) {
      // Need to MOVE between collections
      const movedBlog = await moveBlog(id, oldStatus, targetStatus);
      if (!movedBlog) {
        return res.status(404).json({ message: 'Error moving blog document' });
      }
      // Apply updates to the moved document
      Object.assign(movedBlog, otherFields);
      movedBlog.status = targetStatus;
      await movedBlog.save();
      return res.json({ message: 'Blog updated and moved successfully', blog: movedBlog });
    } else {
      // Same collection, just update and save
      Object.assign(blog, otherFields);
      blog.status = targetStatus;
      await blog.save();
      return res.json({ message: 'Blog updated successfully', blog });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADMIN or Author — delete blog
app.delete('/blogs/:id', requireLogin, async (req, res) => {
  try {
    const id = req.params.id;
    const userEmail = req.headers['x-email'];
    const userRole = req.role;

    const searchResult = await findBlogAnywhere(id);
    if (!searchResult) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    const { blog, model: CurrentModel } = searchResult;

    // Only the author or admin can delete
    if (userRole !== 'admin' && blog.authorEmail !== userEmail) {
      return res.status(403).json({ message: 'You do not have permission to delete this blog' });
    }

    await CurrentModel.deleteOne({ id });
    res.json({ message: 'Blog deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


/* ================= COMMENTS ================= */

// USER / ADMIN — like/unlike blog
app.post('/blogs/:id/like', requireLogin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const userEmail = req.headers['x-email'];

    if (!userEmail) {
      return res.status(400).json({ message: 'User email required' });
    }

    const result = await findBlogAnywhere(id);
    if (!result) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    const { blog } = result;

    if (!blog.likes) {
      blog.likes = [];
    }

    const index = blog.likes.indexOf(userEmail);

    if (index === -1) {
      blog.likes.push(userEmail); // Like
    } else {
      blog.likes.splice(index, 1); // Unlike
    }

    await blog.save();
    res.json({ likes: blog.likes, isLiked: index === -1 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUBLIC — get comments for blog
app.get('/comments/:blogId', async (req, res) => {
  try {
    const comments = await Comment.find({ blogId: req.params.blogId });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// USER / ADMIN — add comment
app.post('/comments', requireLogin, async (req, res) => {
  try {
    if (!req.body.blogId || !req.body.text) {
      return res.status(400).json({ message: 'Blog ID and text required' });
    }

    const comment = new Comment({
      id: Date.now(),
      blogId: req.body.blogId,
      text: req.body.text,
      role: req.role,
      username: req.headers['x-username'] || 'Anonymous',
      createdAt: new Date().toISOString()
    });

    await comment.save();
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================= ANALYTICS ================= */

app.get('/api/analytics/stats', requireAdmin, async (req, res) => {
  try {
    // Collect from ALL collections
    const publishedBlogs = await PublishedBlog.find({});
    const pendingBlogs = await PendingBlog.find({});
    const draftBlogs = await DraftBlog.find({});
    const rejectedBlogs = await RejectedBlog.find({});
    const legacyBlogs = await LegacyBlog.find({});
    
    const allBlogs = [...publishedBlogs, ...pendingBlogs, ...draftBlogs, ...rejectedBlogs, ...legacyBlogs];
    
    const comments = await Comment.find({});
    const users = await User.find({});

    // 1. Basic Counts
    const counts = {
      users: users.length,
      published: publishedBlogs.length,
      pending: pendingBlogs.length,
      comments: comments.length
    };

    // 2. Category Distribution (only published)
    const categoryData = {};
    publishedBlogs.forEach(b => {
      const cat = b.category || 'General';
      categoryData[cat] = (categoryData[cat] || 0) + 1;
    });

    // 3. Engagement (Likes)
    let totalLikes = 0;
    allBlogs.forEach(b => {
      if (b.likes && Array.isArray(b.likes)) {
        totalLikes += b.likes.length;
      }
    });

    // 4. Detailed Category Stats
    const categoryStats = {};
    allBlogs.forEach(b => {
      const cat = b.category || 'General';
      if (!categoryStats[cat]) {
        categoryStats[cat] = { posts: 0, likes: 0, comments: 0 };
      }
      if (b.status === 'published') categoryStats[cat].posts++;
      if (b.likes) categoryStats[cat].likes += b.likes.length;

      const blogComments = comments.filter(c => c.blogId == b.id).length;
      categoryStats[cat].comments += blogComments;
    });

    // 5. Author Performance Leaderboard
    const authorMap = {};
    allBlogs.forEach(b => {
      const author = b.author || 'Anonymous';
      if (!authorMap[author]) {
        authorMap[author] = { posts: 0, likes: 0, comments: 0, engagement: 0 };
      }
      if (b.status === 'published') authorMap[author].posts++;
      if (b.likes) authorMap[author].likes += b.likes.length;

      const blogComments = comments.filter(c => c.blogId == b.id).length;
      authorMap[author].comments += blogComments;
    });

    const authorStats = Object.keys(authorMap).map(name => {
      const stats = authorMap[name];
      return {
        name,
        ...stats,
        engagement: stats.likes + stats.comments
      };
    })
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 5);

    // 6. Top Blogs
    const topBlogs = publishedBlogs
      .map(b => {
        const likes = b.likes ? b.likes.length : 0;
        const blogComments = comments.filter(c => c.blogId == b.id).length;
        return {
          id: b.id,
          title: b.title,
          author: b.author,
          category: b.category,
          engagement: likes + blogComments,
          likes,
          comments: blogComments
        };
      })
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 5);

    // 7. Activity Over Time
    const activityData = {};
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    last7Days.forEach(date => {
      activityData[date] = allBlogs.filter(b => b.createdAt.toISOString().startsWith(date)).length;
    });

    res.json({
      counts,
      categoryData,
      categoryStats,
      topBlogs,
      authorStats,
      engagement: {
        totalLikes
      },
      activityData
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================= START SERVER ================= */

const errorHandler = require("./middleware/errorhandler");

// routes ABOVE this
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📊 Analytics & Like features ready!`);
});



const asyncHandler = require("./middleware/asyncHandler");

// exports.getBlogs = asyncHandler(async (req, res) => {
//   res.json({ success: true, blogs });
// });




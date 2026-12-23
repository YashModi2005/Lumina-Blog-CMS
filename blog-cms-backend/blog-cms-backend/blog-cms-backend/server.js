const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();
const mongoose = require('mongoose');

const { optionalLogin, requireLogin, requireAdmin } = require('./rolegaurd');
const { sendError, numericId } = require('./middleware/errors');
const { writeLimit } = require('./middleware/limits');
const website = require('./website');
const { demoMode, demoLogins, connectDemo, keepDemoFresh } = require('./demo');

const app = express();
const PORT = process.env.PORT || 3000;

/* ================= MIDDLEWARE ================= */

// Security headers. Blog covers may come from any https address.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'img-src': ["'self'", 'https:', 'data:'],
      'upgrade-insecure-requests': null // keeps http://localhost working
    }
  }
}));

// Other websites may not call this server. The development website runs on port 4200.
app.use(cors({
  origin: (process.env.CORS_ORIGIN || 'http://localhost:4200').split(',').map(o => o.trim()),
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
if (website.isBuilt) app.use(website.websiteFiles());
app.param('id', numericId);
app.param('blogId', numericId);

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

const STATUSES = ['published', 'pending', 'draft', 'rejected'];

// Published blogs are public. Anything else is only for its author and admins.
function canSee(req, blog) {
  return blog.status === 'published' || req.role === 'admin' || (!!req.email && blog.authorEmail === req.email);
}

// Email addresses are private: visitors only get their own (and admins get all).
// Likes keep their number, and the website can still see if you liked a post.
function hideEmails(req, blog) {
  const data = blog.toObject();
  if (req.role === 'admin' && !demoMode) return data; // the demo admin login is public
  data.likes = (data.likes || []).map(email => (email === req.email ? email : 'someone'));
  if (data.authorEmail !== req.email) delete data.authorEmail;
  return data;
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

    if (req.role !== 'admin' && email !== req.email) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // Search across ALL collections for author's blogs (including legacy)
    const models = [PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog];
    let allAuthorBlogs = [];
    for (const Model of models) {
      const blogs = await Model.find({ authorEmail: email });
      allAuthorBlogs = allAuthorBlogs.concat(blogs);
    }

    res.json(allAuthorBlogs.map(blog => hideEmails(req, blog)));
  } catch (err) {
    sendError(res, err);
  }
});

/* ================= RANDOM BLOG ================= */
app.get('/api/blogs/random', optionalLogin, async (req, res) => {
  try {
    const count = await PublishedBlog.countDocuments();
    if (count === 0) {
      return res.status(404).json({ message: 'No published blogs found' });
    }
    const randomIndex = Math.floor(Math.random() * count);
    const randomBlogs = await PublishedBlog.find().skip(randomIndex).limit(1);
    const randomBlog = randomBlogs[0];
    res.json(hideEmails(req, randomBlog));
  } catch (err) {
    sendError(res, err);
  }
});

// Auth routes (register / login)
app.use('/api', require('./auth'));

/* ================= DEMO MODE ================= */

// Tells the website whether to show the demo notice and logins.
app.get('/api/demo', (req, res) => {
  res.json(demoMode ? { demo: true, logins: demoLogins } : { demo: false });
});

/* ================= HEALTH CHECK ================= */

// For the hosting service: 200 when the app and the database work.
app.get('/healthz', async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'database unavailable' });
  }
});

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

// Search text is plain text, not a pattern: "c++" must not break the search.
function escapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ✅ Server-Side Filtering & Sorting with Mongoose
async function getFilteredBlogs(query) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 5, 1), 1000);
  const status = query.status || 'published';
  const author = escapeRegex(query.author);
  const authorEmail = query.authorEmail;
  const search = escapeRegex(query.search).trim();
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

// Everyone may list published blogs. Other statuses: admins see all, authors only their own.
async function listBlogs(req, res, query) {
  try {
    const isPublic = !query.status || query.status === 'published';
    if (!isPublic && !STATUSES.includes(query.status)) {
      return res.status(400).json({ message: 'Unknown status' });
    }
    if (!isPublic && !req.user) {
      return res.status(401).json({ message: 'Login required' });
    }
    if (!isPublic && req.role !== 'admin') {
      query = { ...query, authorEmail: req.email };
    }
    const result = await getFilteredBlogs(query);
    res.json({ ...result, data: result.data.map(blog => hideEmails(req, blog)) });
  } catch (err) {
    sendError(res, err);
  }
}

app.get('/blogs', optionalLogin, (req, res) => listBlogs(req, res, req.query));

/* ================= ADMIN STATUS ROUTES ================= */

app.get('/api/admin/blogs/pending', requireAdmin, async (req, res) => {
  try {
    const query = { ...req.query, status: 'pending' };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/admin/blogs/published', requireAdmin, async (req, res) => {
  try {
    const query = { ...req.query, status: 'published' };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/admin/blogs/drafts', requireAdmin, async (req, res) => {
  try {
    const query = { ...req.query, status: 'draft' };
    const result = await getFilteredBlogs(query);
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
});

// ✅ Shortcut for manual verification
app.get('/status=:statusVal', optionalLogin, (req, res) =>
  listBlogs(req, res, { ...req.query, status: req.params.statusVal })
);

// PUBLIC — view single blog
app.get('/blogs/:id', optionalLogin, async (req, res) => {
  try {
    const result = await findBlogAnywhere(req.params.id);

    if (!result || !canSee(req, result.blog)) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    res.json(hideEmails(req, result.blog));
  } catch (err) {
    sendError(res, err);
  }
});

// USER / ADMIN — add blog
app.post('/blogs', writeLimit, requireLogin, async (req, res) => {
  try {
    if (!req.body?.title) {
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

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Unknown status' });
    }

    const Model = getModel(status);
    const blog = new Model({
      id: Date.now(),
      title: req.body.title,
      author: req.user.name,
      authorEmail: req.email,
      category: req.body.category || 'General',
      content: req.body.content || '',
      image: req.body.image || '',
      status: status,
      createdAt: new Date().toISOString()
    });

    await blog.save();
    res.status(201).json(blog);
  } catch (err) {
    sendError(res, err);
  }
});

// USER / ADMIN — update blog
app.put('/blogs/:id', requireLogin, async (req, res) => {
  try {
    const id = req.params.id;
    const userEmail = req.email;
    const userRole = req.role;

    // Search anywhere to find the current blog
    const searchResult = await findBlogAnywhere(id);
    if (!searchResult) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    const { blog, model: CurrentModel } = searchResult;
    const body = req.body || {};

    // Admin can edit anything, Author can edit their own
    if (userRole !== 'admin' && blog.authorEmail !== userEmail) {
      return res.status(403).json({ message: 'You do not have permission to edit this blog' });
    }

    // Determine target status
    let requestedStatus = body.status || blog.status;
    let targetStatus = requestedStatus;

    if (userRole !== 'admin') {
      targetStatus = (requestedStatus === 'draft') ? 'draft' : 'pending';
    } else if (!STATUSES.includes(targetStatus)) {
      return res.status(400).json({ message: 'Unknown status' });
    }

    // Only these fields can be changed. Likes, dates and owner are never taken from the request.
    const editable = ['title', 'category', 'content', 'image'];
    if (userRole === 'admin') editable.push('author', 'adminComment');
    const changes = {};
    for (const field of editable) {
      if (body[field] !== undefined) changes[field] = body[field];
    }

    if (targetStatus !== blog.status) {
      // Need to MOVE between collections: save the new copy first, then remove the old one
      const movedBlog = new (getModel(targetStatus))({ ...blog.toObject(), ...changes, status: targetStatus });
      await movedBlog.save();
      await CurrentModel.deleteOne({ id });
      return res.json({ message: 'Blog updated and moved successfully', blog: hideEmails(req, movedBlog) });
    } else {
      // Same collection, just update and save
      Object.assign(blog, changes);
      await blog.save();
      return res.json({ message: 'Blog updated successfully', blog: hideEmails(req, blog) });
    }
  } catch (err) {
    sendError(res, err);
  }
});

// ADMIN or Author — delete blog
app.delete('/blogs/:id', requireLogin, async (req, res) => {
  try {
    const id = req.params.id;
    const userEmail = req.email;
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
    sendError(res, err);
  }
});


/* ================= COMMENTS ================= */

// USER / ADMIN — like/unlike blog
app.post('/blogs/:id/like', requireLogin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const userEmail = req.email;

    const result = await findBlogAnywhere(id);
    if (!result || !canSee(req, result.blog)) {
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
    res.json({ likes: hideEmails(req, blog).likes, isLiked: index === -1 });
  } catch (err) {
    sendError(res, err);
  }
});

// PUBLIC — get comments for blog
app.get('/comments/:blogId', async (req, res) => {
  try {
    const comments = await Comment.find({ blogId: req.params.blogId });
    res.json(comments);
  } catch (err) {
    sendError(res, err);
  }
});

// USER / ADMIN — add comment
app.post('/comments', writeLimit, requireLogin, async (req, res) => {
  try {
    if (!req.body?.blogId || !req.body.text) {
      return res.status(400).json({ message: 'Blog ID and text required' });
    }

    const result = await findBlogAnywhere(Number(req.body.blogId));
    if (!result || !canSee(req, result.blog)) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    const comment = new Comment({
      id: Date.now(),
      blogId: req.body.blogId,
      text: req.body.text,
      role: req.role,
      username: req.user.name,
      createdAt: new Date().toISOString()
    });

    await comment.save();
    res.status(201).json(comment);
  } catch (err) {
    sendError(res, err);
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
    sendError(res, err);
  }
});

/* ================= START SERVER ================= */

const errorHandler = require("./middleware/errorhandler");

// routes ABOVE this
if (website.isBuilt) app.use(website.websitePages);
app.use(errorHandler);

let connecting;

// Connects once. On Vercel this runs for every request, so it must be quick when already connected.
async function connectDatabase() {
  if (!process.env.MONGODB_URI && (!demoMode || process.env.VERCEL)) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }
  connecting ??= (demoMode ? connectDemo() : mongoose.connect(process.env.MONGODB_URI)).catch(err => {
    connecting = undefined; // try again next time
    throw err;
  });
  await connecting;
  if (demoMode) await keepDemoFresh();
}

async function start() {
  await connectDatabase();
  if (demoMode) {
    setInterval(() => keepDemoFresh().catch(err => console.error('Demo reset failed:', err.message)), 60 * 60 * 1000).unref();
  }
  console.log(`✅ Connected to MongoDB${demoMode ? ' (demo mode)' : ''}`);
  app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📊 Analytics & Like features ready!`);
  });
}

// `node server.js` starts the server; the tests only import the app.
if (require.main === module) {
  start().catch(err => {
    console.error('❌ Could not start:', err.message);
    process.exit(1);
  });
}

app.connectDatabase = connectDatabase; // used by api/index.js on Vercel
module.exports = app;

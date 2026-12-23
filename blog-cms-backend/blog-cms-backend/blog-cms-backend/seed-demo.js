// Adds demo accounts and sample posts, so you can try the project right after installing it.
// Usage: npm run seed
// Nothing is deleted. The passwords are public (they are in the README), so this only
// runs on a database on your own computer.
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const Comment = require('./models/Comment');
const { PublishedBlog, PendingBlog, DraftBlog, RejectedBlog, LegacyBlog } = require('./models/Blog');

// The website reads the joining date from the id (a time in milliseconds): 1 January 2026.
const USERS = [
  { id: 1767250000101, name: 'Demo Admin', email: 'admin@lumina.test', password: 'Admin@123', role: 'admin' },
  { id: 1767250000102, name: 'Asha Patel', email: 'asha@lumina.test', password: 'Author@123', role: 'user' },
  { id: 1767250000103, name: 'Ravi Kumar', email: 'ravi@lumina.test', password: 'Author@123', role: 'user' }
];
const [, ASHA, RAVI] = USERS;

const POSTS = [
  {
    id: 1001, user: ASHA, status: 'published', category: 'Tech', likes: [RAVI.email],
    title: 'Five habits that make you a better programmer',
    content: 'Good code is mostly good habits. Read the error message fully before you search for it. Make one small change at a time and run the program after each one. Give variables names that explain themselves. Save your work with Git every day, with a message that says why you made the change. Finally, ask someone to read your code. A second pair of eyes finds in one minute what you can miss for an hour. None of these habits is hard, but together they make a great difference.'
  },
  {
    id: 1002, user: RAVI, status: 'published', category: 'Travel', likes: [],
    title: 'A weekend in Udaipur on a small budget',
    content: 'Udaipur is easy to enjoy without spending much. Start early at Lake Pichola, when the water is quiet and the light is soft. Walk through the old city, where the narrow lanes are full of small workshops and tea stalls. Visit the City Palace in the morning before the crowd arrives. In the evening, climb to a rooftop cafe and watch the lights come on around the lake. Two days are enough to see the main places, and walking is the best way to travel between them.'
  },
  {
    id: 1003, user: ASHA, status: 'pending', category: 'Health', likes: [],
    title: 'Simple lunches you can make in ten minutes',
    content: 'A healthy lunch does not need a long recipe. Mix boiled chickpeas with onion, tomato, lemon and coriander for a quick salad. Fill a roti with paneer and vegetables from last night. Curd rice with cucumber is light and keeps you cool in summer. If you cut the vegetables in the evening, the morning becomes much easier. Keep a small box of roasted nuts for later. The goal is not a perfect meal. The goal is food that you can really make on a busy day.'
  },
  {
    id: 1004, user: RAVI, status: 'rejected', category: 'Business', likes: [],
    adminComment: 'Good idea, but please add examples and make it longer.',
    title: 'Start a business today',
    content: 'Everyone can start a business. Just begin.'
  }
];

const COLLECTIONS = { published: PublishedBlog, pending: PendingBlog, draft: DraftBlog, rejected: RejectedBlog };

async function seedDemo() {
  for (const { password, ...user } of USERS) {
    const existing = await User.findOne({ email: user.email });
    const account = existing || new User(user);
    account.password = await bcrypt.hash(password, 10); // running this again resets the demo passwords
    account.role = user.role;
    await account.save();
  }

  let added = 0;
  for (const { user, ...post } of POSTS) {
    // A post may have moved (for example, you approved it), so look everywhere.
    const found = await Promise.all([...Object.values(COLLECTIONS), LegacyBlog].map(M => M.exists({ id: post.id })));
    if (found.some(Boolean)) continue;
    await COLLECTIONS[post.status].create({ ...post, author: user.name, authorEmail: user.email });
    added++;
  }

  if (!(await Comment.exists({ id: 5001 }))) {
    await Comment.create({ id: 5001, blogId: 1001, text: 'Very useful, thank you!', role: 'user', username: RAVI.name });
  }

  return added;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env first.');
  }
  if (!/^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(uri)) {
    throw new Error('Demo accounts have public passwords, so they are only created on a local MongoDB (localhost).');
  }

  await mongoose.connect(uri);
  const added = await seedDemo();

  console.log(`✅ Demo data ready (${added} new posts).\n\n   Role    Email               Password`);
  for (const u of USERS) {
    console.log(`   ${(u.role === 'admin' ? 'Admin' : 'Author').padEnd(7)} ${u.email.padEnd(19)} ${u.password}`);
  }
}

// `npm run seed` runs main(). Demo mode (demo.js) only uses seedDemo().
if (require.main === module) {
  main()
    .catch(err => {
      console.error('❌', err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { seedDemo, USERS };

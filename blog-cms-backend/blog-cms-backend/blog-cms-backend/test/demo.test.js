// Demo mode may only ever touch its own database.
// Uses the same MongoDB server as api.test.js (MONGODB_URI_TEST), in the database "lumina_demo".
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const server = (process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/lumina_test').replace(/\/[^/]*$/, '/a_real_blog');
process.env.DEMO_MODE = 'true';
process.env.MONGODB_URI = server;
process.env.JWT_SECRET = 'test-secret';

const app = require('../server');
const User = require('../models/User');
const { PublishedBlog } = require('../models/Blog');
const DAY = 24 * 60 * 60 * 1000;

after(() => mongoose.disconnect());

test('demo mode uses its own database, whatever the address says', async () => {
  await mongoose.createConnection(server).asPromise().then(async real => {
    await real.collection('users').deleteMany({});
    await real.collection('users').insertOne({ id: 1, name: 'Real person' });

    await app.connectDatabase();
    assert.equal(mongoose.connection.name, 'lumina_demo');
    assert.equal(await real.collection('users').countDocuments(), 1);
    await real.close();
  });
});

test('sample data comes back after a day, and only then', async () => {
  const state = mongoose.connection.collection('demo_state');
  const { resetIfDue } = require('../demo');
  await state.deleteMany({});
  assert.equal(await resetIfDue(), true);
  assert.equal(await PublishedBlog.countDocuments(), 2);

  await User.create({ id: 5, name: 'Visitor', email: 'visitor@example.com', password: 'x' });
  assert.equal(await resetIfDue(), false);
  assert.equal(await User.countDocuments(), 4);

  await state.updateOne({ _id: 'demo' }, { $set: { resetAt: new Date(Date.now() - DAY - 1000) } });
  const results = await Promise.all([resetIfDue(), resetIfDue(), resetIfDue()]); // several servers at once
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(await User.countDocuments(), 3);
});

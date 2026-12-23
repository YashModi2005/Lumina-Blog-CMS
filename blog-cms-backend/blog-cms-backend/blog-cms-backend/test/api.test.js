// Needs a MongoDB for testing. Everything in this database is deleted!
// Default: mongodb://127.0.0.1:27017/lumina_test (change with MONGODB_URI_TEST)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test-secret';
const app = require('../server');
const User = require('../models/User');
const { PublishedBlog, PendingBlog, LegacyBlog } = require('../models/Blog');

const URI = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/lumina_test';
if (!/test/i.test(new URL(URI).pathname)) throw new Error('The test database name must contain "test", because the tests empty it.');
let server, base, admin, asha, ravi;

async function call(method, path, { token, body, headers } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
}

async function signUp(name, email) {
  assert.equal((await call('POST', '/api/register', { body: { name, email, password: 'secret123' } })).status, 201);
  return (await call('POST', '/api/login', { body: { email, password: 'secret123' } })).body;
}

const write = (user, extra) =>
  call('POST', '/blogs', { token: user.token, body: { title: 'My first post', content: 'Hello', ...extra } });

before(async () => {
  await mongoose.connect(URI);
  for (const name of Object.values(mongoose.models)) await name.deleteMany({});
  await User.create({ id: 1, name: 'Boss', email: 'boss@example.com', password: await bcrypt.hash('secret123', 4), role: 'admin' });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  admin = (await call('POST', '/api/login', { body: { email: 'boss@example.com', password: 'secret123' } })).body;
  asha = await signUp('Asha', 'asha@example.com');
  ravi = await signUp('Ravi', 'ravi@example.com');
});

after(async () => {
  server.close();
  await mongoose.disconnect();
});

test('LU-01: x-role header gives no access', async () => {
  const headers = { 'x-role': 'admin', 'x-userid': '1', 'x-email': 'boss@example.com' };
  for (const path of ['/api/users', '/api/analytics/stats', '/api/admin/blogs/pending', '/api/blogs/author/boss@example.com']) {
    assert.equal((await call('GET', path, { headers })).status, 401, path);
  }
  assert.equal((await call('PUT', '/api/users/1', { headers, body: { name: 'Hacked' } })).status, 401);
  // A normal user cannot upgrade themselves with the header either.
  assert.equal((await call('GET', '/api/users', { token: asha.token, headers })).status, 403);
});

test('fake, expired and unsigned tokens are refused', async () => {
  const none = [{ alg: 'none', typ: 'JWT' }, { id: 1 }].map(p => Buffer.from(JSON.stringify(p)).toString('base64url'));
  const bad = [
    'abc',
    jwt.sign({ id: 1 }, 'wrong-secret'),
    jwt.sign({ id: 1 }, 'test-secret', { expiresIn: -1 }),
    `${none.join('.')}.`
  ];
  for (const token of bad) assert.equal((await call('GET', '/api/users', { token })).status, 401);
});

test('no response contains a password hash', async () => {
  const list = await call('GET', '/api/users', { token: admin.token });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 3);
  const own = await call('GET', `/api/users/${asha.id}`, { token: asha.token });
  assert.equal(own.body.email, 'asha@example.com');
  assert.ok(!/password|\$2b\$/.test(JSON.stringify([list.body, own.body, asha])));
});

test('users can only see and edit their own profile', async () => {
  assert.equal((await call('GET', `/api/users/${ravi.id}`, { token: asha.token })).status, 403);
  assert.equal((await call('PUT', `/api/users/${ravi.id}`, { token: asha.token, body: { name: 'X' } })).status, 403);
  const saved = await call('PUT', `/api/users/${asha.id}`, { token: asha.token, body: { bio: 'Writer', role: 'admin' } });
  assert.equal(saved.body.user.bio, 'Writer');
  const again = await call('POST', '/api/login', { body: { email: 'asha@example.com', password: 'secret123' } });
  assert.deepEqual([again.status, again.body.role], [200, 'user']); // password kept, role unchanged
});

test('login rejects wrong and non-text values', async () => {
  assert.equal((await call('POST', '/api/login', { body: { email: 'boss@example.com', password: 'nope' } })).status, 401);
  assert.equal((await call('POST', '/api/login', { body: { email: { $ne: null }, password: 'secret123' } })).status, 400);
  assert.equal((await call('POST', '/api/login')).status, 400);
});

test('author comes from the login, and users cannot publish directly', async () => {
  const { status, body } = await write(asha, { status: 'published', author: 'Boss', authorEmail: 'boss@example.com', likes: ['a', 'b'] });
  assert.equal(status, 201);
  assert.deepEqual([body.status, body.author, body.authorEmail, body.likes], ['pending', 'Asha', 'asha@example.com', []]);
});

test('LU-06: unpublished posts are only for the author and admins', async () => {
  const { body: blog } = await write(asha);
  assert.equal((await call('GET', '/blogs?status=pending')).status, 401);
  assert.equal((await call('GET', '/status=draft')).status, 401);
  assert.equal((await call('GET', `/blogs/${blog.id}`)).status, 404);
  assert.equal((await call('GET', `/blogs/${blog.id}`, { token: ravi.token })).status, 404);
  assert.equal((await call('GET', `/blogs/${blog.id}`, { token: asha.token })).status, 200);
  const others = await call('GET', '/blogs?status=pending&authorEmail=asha@example.com', { token: ravi.token });
  assert.equal(others.body.total, 0);
  assert.ok((await call('GET', '/blogs?status=pending', { token: admin.token })).body.total >= 1);
});

test('approve, like, comment, edit, reject and delete', async () => {
  const { body: blog } = await write(asha);
  const url = `/blogs/${blog.id}`;
  assert.equal((await call('PUT', url, { token: ravi.token, body: { status: 'published' } })).status, 403);
  assert.equal((await call('PUT', url, { token: admin.token, body: { status: 'published' } })).status, 200);
  assert.equal((await call('GET', url)).body.status, 'published');
  assert.equal(await PendingBlog.countDocuments({ id: blog.id }), 0);

  assert.deepEqual((await call('POST', `${url}/like`, { token: ravi.token })).body.likes, ['ravi@example.com']);
  const comment = await call('POST', '/comments', { token: ravi.token, headers: { 'x-username': 'Boss' }, body: { blogId: blog.id, text: 'Nice', role: 'admin' } });
  assert.deepEqual([comment.status, comment.body.username, comment.body.role], [201, 'Ravi', 'user']);
  assert.equal((await call('GET', `/comments/${blog.id}`)).body.length, 1);

  // The author edits a live post: it goes back to review, and likes cannot be faked.
  await call('PUT', url, { token: asha.token, body: { title: 'Better title', likes: ['x', 'y'], author: 'Boss', status: 'published' } });
  const edited = (await call('GET', url, { token: asha.token })).body;
  assert.deepEqual([edited.title, edited.author, edited.status, edited.likes], ['Better title', 'Asha', 'pending', ['someone']]);

  await call('PUT', url, { token: admin.token, body: { status: 'rejected', adminComment: 'Too short' } });
  assert.equal((await call('GET', url, { token: asha.token })).body.adminComment, 'Too short');
  assert.equal((await call('DELETE', url, { token: ravi.token })).status, 403);
  assert.equal((await call('DELETE', url, { token: asha.token })).status, 200);
  assert.equal((await call('GET', url, { token: admin.token })).status, 404);
});

test('a post in the old "blogs" collection can be approved', async () => {
  await LegacyBlog.create({ id: 77, title: 'Old post', author: 'Asha', authorEmail: 'asha@example.com', status: 'pending' });
  assert.equal((await call('PUT', '/blogs/77', { token: admin.token, body: { status: 'published' } })).status, 200);
  assert.equal(await PublishedBlog.countDocuments({ id: 77 }), 1);
  assert.equal(await LegacyBlog.countDocuments({ id: 77 }), 0);
});

test('bad input gives 400, not 500', async () => {
  assert.equal((await call('GET', '/blogs/abc')).status, 400);
  assert.equal((await call('GET', '/comments/abc')).status, 400);
  assert.equal((await call('GET', '/blogs?status=nonsense')).status, 400);
  assert.equal((await call('GET', '/blogs?page=-5&limit=-1')).status, 200);
  assert.equal((await call('GET', '/blogs?search=c%2B%2B(')).status, 200);
  assert.equal((await write(asha, { title: { a: 1 } })).status, 400);
  assert.equal((await write(admin, { status: 'nonsense' })).status, 400);
});

test('admin pages work with a real admin login', async () => {
  for (const path of ['/api/analytics/stats', '/api/admin/blogs/pending', '/api/admin/blogs/published', '/api/admin/blogs/drafts']) {
    assert.equal((await call('GET', path, { token: admin.token })).status, 200, path);
  }
});

test('visitors never see email addresses', async () => {
  const { body: blog } = await write(asha, { title: 'Private emails' });
  await call('PUT', `/blogs/${blog.id}`, { token: admin.token, body: { status: 'published' } });
  await call('POST', `/blogs/${blog.id}/like`, { token: ravi.token });
  const liked = await call('POST', `/blogs/${blog.id}/like`, { token: asha.token });
  assert.deepEqual(liked.body.likes, ['someone', 'asha@example.com']);

  for (const path of ['/blogs?limit=100', `/blogs/${blog.id}`, '/api/blogs/random', '/status=published', `/comments/${blog.id}`]) {
    const { status, body } = await call('GET', path);
    assert.equal(status, 200, path);
    assert.ok(!JSON.stringify(body).includes('@'), path);
  }
  // The author still sees their own address, and the number of likes stays correct.
  const own = (await call('GET', `/blogs/${blog.id}`, { token: asha.token })).body;
  assert.deepEqual([own.authorEmail, own.likes.length], ['asha@example.com', 2]);
});

test('health check, security headers and allowed websites', async () => {
  const res = await fetch(`${base}/healthz`, { headers: { Origin: 'https://evil.example' } });
  assert.deepEqual([res.status, await res.json()], [200, { status: 'ok' }]);
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.notEqual(res.headers.get('access-control-allow-origin'), 'https://evil.example');
});

test('very long comments are refused', async () => {
  const { body } = await call('GET', '/blogs');
  const long = await call('POST', '/comments', { token: ravi.token, body: { blogId: body.data[0].id, text: 'x'.repeat(2001) } });
  assert.equal(long.status, 400);
});

// Keep this one last: afterwards this test run can no longer log in.
test('password guessing is stopped', async () => {
  let last;
  for (let i = 0; i < 21; i++) {
    last = await call('POST', '/api/login', { headers: { 'X-Forwarded-For': `9.9.9.${i}`, 'CF-Connecting-IP': `8.8.8.${i}` }, body: { email: 'boss@example.com', password: `guess${i}` } });
  }
  assert.equal(last.status, 429);
  assert.match(last.body.message, /Too many/);
});

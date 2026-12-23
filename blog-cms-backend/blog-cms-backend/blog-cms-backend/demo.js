// Demo mode (DEMO_MODE=true): a public showcase with sample data and public logins.
// Everything visitors add is deleted once a day.
//
// Where the demo data lives:
// - MONGODB_URI is set (Vercel): in a database of its own called "lumina_demo".
//   Other databases at that address are never read or changed.
// - MONGODB_URI is not set (Render): in a small database that this server starts itself.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');
const { seedDemo, USERS } = require('./seed-demo');

const DEMO_DATABASE = 'lumina_demo';
const PROGRAM = path.join(__dirname, '.demo-db', 'ferretdb');
const ADDRESS = '127.0.0.1:27018'; // reachable only from this machine
const ONE_DAY = 24 * 60 * 60 * 1000;
const TEN_MINUTES = 10 * 60 * 1000;

const demoMode = process.env.DEMO_MODE === 'true';

const demoLogins = USERS.slice(0, 2).map(({ email, password, role }) => ({
  role: role === 'admin' ? 'Admin' : 'Author',
  email,
  password
}));

// Remembers when the sample data was last put back.
const DemoState = mongoose.model('DemoState', new mongoose.Schema({ _id: String, resetAt: Date }), 'demo_state');

// Puts the sample data back when it is more than a day old (or not there yet).
async function resetIfDue() {
  const now = Date.now();
  try {
    // Finds the entry only when it is old. When it is still fresh, creating a second one
    // fails with error 11000. So only one server at a time can do the reset.
    await DemoState.updateOne({ _id: 'demo', resetAt: { $lt: new Date(now - ONE_DAY) } }, { resetAt: new Date(now) }, { upsert: true });
  } catch (err) {
    if (err.code === 11000) return false;
    throw err;
  }

  try {
    for (const model of Object.values(mongoose.models)) {
      if (model !== DemoState) await model.deleteMany({});
    }
    await seedDemo();
  } catch (err) {
    await DemoState.deleteOne({ _id: 'demo' }); // try again at the next visit
    throw err;
  }
  return true;
}

let nextCheck = 0;

// Cheap enough to call for every request: it looks into the database every ten minutes.
async function keepDemoFresh() {
  if (Date.now() < nextCheck) return;
  nextCheck = Date.now() + TEN_MINUTES;
  try {
    await resetIfDue();
  } catch (err) {
    nextCheck = 0;
    throw err;
  }
}

async function startOwnDatabase() {
  if (!fs.existsSync(PROGRAM)) {
    throw new Error('Demo mode needs MONGODB_URI, or the demo database that render-build.sh downloads.');
  }
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'lumina-demo-'));
  const database = spawn(
    PROGRAM,
    ['--handler=sqlite', `--sqlite-url=file:${folder}/`, `--state-dir=${folder}`, `--listen-addr=${ADDRESS}`, '--debug-addr=-', '--telemetry=disable', '--log-level=error'],
    { stdio: ['ignore', 'inherit', 'inherit'], env: { PATH: process.env.PATH, DO_NOT_TRACK: '1' } } // no secrets
  );
  // Without its database the site is useless: stop, so that the hosting service restarts it.
  database.on('error', err => { console.error('❌ Demo database:', err.message); process.exit(1); });
  database.on('exit', code => { console.error(`❌ Demo database stopped (${code}).`); process.exit(1); });
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => { database.removeAllListeners('exit'); database.kill(); process.exit(0); });
  }
  return `mongodb://${ADDRESS}/`;
}

async function connectDemo() {
  const address = process.env.MONGODB_URI || (await startOwnDatabase());
  await mongoose.connect(address, { dbName: DEMO_DATABASE, serverSelectionTimeoutMS: 10000 });
  await keepDemoFresh();
}

// The demo admin login is public, so real visitors' addresses must stay hidden from it.
function hideVisitorEmail(user) {
  const data = user.toObject();
  if (demoMode && !USERS.some(u => u.email === data.email)) data.email = 'hidden in the demo';
  return data;
}

module.exports = { demoMode, demoLogins, connectDemo, keepDemoFresh, resetIfDue, hideVisitorEmail };

// Create an admin, or make an existing user an admin and set a new password.
// Usage: node create-admin.js you@example.com "your-password" "Your Name"
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');

async function main() {
  const [email, password, name = 'Admin'] = process.argv.slice(2);
  if (!email || !password || password.length < 8) {
    throw new Error('Usage: node create-admin.js <email> <password, 8+ characters> [name]');
  }
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env first.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const user = (await User.findOne({ email })) || new User({ id: Date.now(), email, name });
  user.password = await bcrypt.hash(password, 10);
  user.role = 'admin';
  await user.save();
  console.log(`✅ ${email} is now an admin.`);
}

main()
  .catch(err => {
    console.error('❌', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

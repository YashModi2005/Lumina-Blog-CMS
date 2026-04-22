// const express = require('express');
// const fs = require('fs');
// const path = require('path');
// const router = express.Router();

// const USERS_FILE = path.join(__dirname, 'users.json');

// function readUsers() {
//   if (!fs.existsSync(USERS_FILE)) {
//     fs.writeFileSync(USERS_FILE, JSON.stringify([]));
//   }
//   return JSON.parse(fs.readFileSync(USERS_FILE));
// }

// function writeUsers(users) {
//   fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
// }

// router.get('/users', (req, res) => {
//   res.json(readUsers());
// });


// /* ===== REGISTER ===== */
// router.post('/register', (req, res) => {
//       console.log('LOGIN BODY:', req.body); // 👈 ADD THIS

//   const users = readUsers();
//   const { name, email, password } = req.body;

//   if (!email || !password) {
//     return res.status(400).json({ message: 'Email & password required' });
//   }

//   if (users.find(u => u.email === email)) {
//     return res.status(409).json({ message: 'User already exists' });
//   }

//   const newUser = {
//     id: Date.now(),
//     name,
//     email,
//     password,
//     role: 'user'
//   };

//   users.push(newUser);
//   writeUsers(users);

//   res.status(201).json({ message: 'Registered successfully' });
// });

// /* ===== LOGIN ===== */
// router.post('/login', (req, res) => {
//   const users = readUsers();
//   const { email, password } = req.body;

//   const user = users.find(
//     u => u.email === email && u.password === password
//   );

//   if (!user) {
//     return res.status(401).json({ message: 'Invalid credentials' });
//   }

// res.json({
//   role: user.role,
//   name: user.name
// });
// });

// module.exports = router;
const bcrypt = require('bcrypt');
const express = require('express');
const router = express.Router();
const User = require('./models/User');

// Validations
const {
  validateRegister,
  validateLogin
} = require('./middleware/validators/authValidator');

/* ===== GET USERS (OPTIONAL / DEBUG) ===== */
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({});
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===== REGISTER ===== */
router.post('/register', validateRegister, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const newUser = new User({
      id: Date.now(),
      name,
      email,
      password: hashedPassword,
      role: 'user',
      createdAt: new Date().toISOString()
    });

    await newUser.save();
    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===== LOGIN ===== */
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      role: user.role,
      name: user.name,
      email: user.email,
      id: user.id,
      createdAt: user.createdAt || user.id
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ===== UPDATE USER PROFILE ===== */
const { requireLogin: authReq } = require('./rolegaurd');

router.put('/users/:id', authReq, async (req, res) => {
  try {
    const targetUserId = Number(req.params.id);
    
    // Security Check: Only allow if it's your own ID or you're an Admin
    if (req.role !== 'admin' && targetUserId !== req.userId) {
      console.warn(`[AUTH] Access Denied: User ${req.userId} tried to edit User ${targetUserId}`);
      return res.status(403).json({ message: 'Forbidden: You can only edit your own profile' });
    }

    const { name, bio } = req.body;
    
    // Update the user
    const user = await User.findOne({ id: targetUserId });
    if (!user) {
      return res.status(404).json({ message: 'User not found in database' });
    }

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;

    await user.save();
    
    console.log(`[AUTH] User ${targetUserId} profile updated successfully.`);
    res.json({ 
      message: 'Profile updated successfully', 
      user: { name: user.name, bio: user.bio, id: user.id } 
    });
  } catch (err) {
    console.error('[AUTH] Update Error:', err.message);
    res.status(500).json({ message: 'Server error during update: ' + err.message });
  }
});

module.exports = router;

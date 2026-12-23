const bcrypt = require('bcryptjs');
const express = require('express');
const router = express.Router();
const User = require('./models/User');
const { createToken, requireLogin, requireAdmin } = require('./rolegaurd');
const { sendError, numericId } = require('./middleware/errors');
const { loginLimit, registerLimit } = require('./middleware/limits');
const { hideVisitorEmail } = require('./demo');

router.param('id', numericId);

// Validations
const {
  validateRegister,
  validateLogin
} = require('./middleware/validators/authValidator');

/* ===== GET USERS (ADMIN) ===== */
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const users = await User.find({});
    res.json(users.map(hideVisitorEmail));
  } catch (err) {
    sendError(res, err);
  }
});

/* ===== GET ONE USER (YOURSELF, OR ANYONE IF ADMIN) ===== */
router.get('/users/:id', requireLogin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (req.role !== 'admin' && id !== req.userId) {
      return res.status(403).json({ message: 'Forbidden: You can only view your own profile' });
    }
    const user = await User.findOne({ id });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(id === req.userId ? user : hideVisitorEmail(user));
  } catch (err) {
    sendError(res, err);
  }
});

/* ===== REGISTER ===== */
router.post('/register', registerLimit, validateRegister, async (req, res) => {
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
    sendError(res, err);
  }
});

/* ===== LOGIN ===== */
router.post('/login', loginLimit, validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      token: createToken(user),
      role: user.role,
      name: user.name,
      email: user.email,
      id: user.id,
      createdAt: user.createdAt || user.id
    });
  } catch (err) {
    sendError(res, err);
  }
});

/* ===== UPDATE USER PROFILE ===== */
router.put('/users/:id', requireLogin, async (req, res) => {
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
    sendError(res, err);
  }
});

module.exports = router;

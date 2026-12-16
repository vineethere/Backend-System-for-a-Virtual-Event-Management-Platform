const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const users = require('../Models/userStore');

const SALT_ROUNDS = 10;

const register = async (req, res) => {
  const { username, email, password, role = 'attendee' } = req.body;
  if (users.findByUsername(username)) throw new AppError(409, 'username is already taken');
  if (users.findByEmail(email)) throw new AppError(409, 'email is already registered');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  users.createUser({ username, email, passwordHash, role });
  res.status(201).json({ user: { username, email, role } });
};

const login = async (req, res) => {
  const { username, password } = req.body;
  const user = users.findByUsername(username);
  // Same message for unknown user and wrong password, so the API
  // doesn't reveal which usernames exist.
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new AppError(401, 'Invalid username or password');

  const token = jwt.sign(
    { username: user.username, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' },
  );
  res.status(200).json({ token });
};

module.exports = { register, login };

// In-memory user store. Kept behind functions so it can be swapped
// for a real database without touching controllers or routes.
const ROLES = ['organizer', 'attendee'];

let users = [];

const findByUsername = (username) => users.find((u) => u.username === username);
const findByEmail = (email) => users.find((u) => u.email === email);

const createUser = ({ username, email, passwordHash, role }) => {
  const user = { username, email, passwordHash, role };
  users.push(user);
  return user;
};

// Test helper: start every test from an empty store.
const resetUsers = () => {
  users = [];
};

module.exports = { ROLES, findByUsername, findByEmail, createUser, resetUsers };

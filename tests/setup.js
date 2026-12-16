// Shared test helpers: a fresh store per test and a quick way to get a token.
const request = require('supertest');
const app = require('../app');
const { resetUsers } = require('../Models/userStore');
const { resetEvents } = require('../Models/eventStore');

process.env.JWT_SECRET = 'test-secret';
delete process.env.SMTP_HOST; // never send real email from tests

const resetStores = () => {
  resetUsers();
  resetEvents();
};

const registerAndLogin = async (username, role = 'attendee') => {
  const email = `${username}@example.com`;
  await request(app).post('/api/v1/auth/register').send({ username, email, password: 'password123', role });
  const res = await request(app).post('/api/v1/auth/login').send({ username, password: 'password123' });
  return { token: res.body.token, email };
};

module.exports = { app, request, resetStores, registerAndLogin };

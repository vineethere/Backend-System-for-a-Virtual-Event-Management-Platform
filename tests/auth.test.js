const jwt = require('jsonwebtoken');
const { app, request, resetStores, registerAndLogin } = require('./setup');

const REGISTER = '/api/v1/auth/register';
const LOGIN = '/api/v1/auth/login';
const valid = { username: 'asha', email: 'asha@example.com', password: 'password123' };

beforeEach(resetStores);

describe('POST /auth/register', () => {
  it('creates a user, defaults role to attendee and never returns the password', async () => {
    const res = await request(app).post(REGISTER).send(valid);
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ username: 'asha', email: 'asha@example.com', role: 'attendee' });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it.each([
    [{ ...valid, username: '' }, /username/],
    [{ ...valid, email: 'not-an-email' }, /email/],
    [{ ...valid, password: 'short' }, /8 characters/],
    [{ ...valid, role: 'admin' }, /role/],
  ])('rejects invalid input with 400 (%#)', async (body, message) => {
    const res = await request(app).post(REGISTER).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(message);
  });

  it('rejects a duplicate username or email with 409', async () => {
    await request(app).post(REGISTER).send(valid);
    const sameName = await request(app).post(REGISTER).send({ ...valid, email: 'other@example.com' });
    const sameEmail = await request(app).post(REGISTER).send({ ...valid, username: 'other' });
    expect(sameName.status).toBe(409);
    expect(sameEmail.status).toBe(409);
  });
});

describe('POST /auth/login', () => {
  it('returns a JWT carrying username, email and role', async () => {
    const { token } = await registerAndLogin('ravi', 'organizer');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ username: 'ravi', email: 'ravi@example.com', role: 'organizer' });
  });

  it('returns the same 401 for a wrong password and an unknown user', async () => {
    await request(app).post(REGISTER).send(valid);
    const wrongPassword = await request(app).post(LOGIN).send({ username: 'asha', password: 'wrong-password' });
    const unknownUser = await request(app).post(LOGIN).send({ username: 'nobody', password: 'password123' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
  });
});

describe('error handling', () => {
  it('returns 400 for malformed JSON and 404 for unknown routes', async () => {
    const badJson = await request(app).post(REGISTER).set('Content-Type', 'application/json').send('{"username":');
    const missing = await request(app).get('/api/v1/nope');
    expect(badJson.status).toBe(400);
    expect(missing.status).toBe(404);
    expect(missing.body.error).toEqual({ status: 404, message: expect.any(String) });
  });
});

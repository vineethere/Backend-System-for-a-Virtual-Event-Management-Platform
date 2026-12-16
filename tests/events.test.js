const jwt = require('jsonwebtoken');
const { app, request, resetStores, registerAndLogin } = require('./setup');
const emailService = require('../Services/emailService');

const EVENTS = '/api/v1/events';
const newEvent = { date: '2027-01-15', time: '18:30', description: 'React Performance Meetup' };
const auth = (token) => ({ Authorization: `Bearer ${token}` });

let organizer;
let otherOrganizer;
let attendee;

beforeEach(async () => {
  resetStores();
  organizer = await registerAndLogin('olivia', 'organizer');
  otherOrganizer = await registerAndLogin('omar', 'organizer');
  attendee = await registerAndLogin('arjun', 'attendee');
});

const createEvent = async (token = organizer.token) => {
  const res = await request(app).post(EVENTS).set(auth(token)).send(newEvent);
  return res.body.event;
};

describe('authentication (401)', () => {
  it.each([
    ['no header', {}],
    ['wrong scheme', { Authorization: 'Token abc' }],
    ['invalid token', { Authorization: 'Bearer not-a-jwt' }],
    ['expired token', { Authorization: `Bearer ${jwt.sign({ email: 'x@example.com', role: 'organizer' }, 'test-secret', { expiresIn: -10 })}` }],
  ])('rejects requests with %s', async (_label, headers) => {
    const res = await request(app).get(EVENTS).set(headers);
    expect(res.status).toBe(401);
  });
});

describe('creating events', () => {
  it('lets an organizer create an event, owned by the token identity', async () => {
    const res = await request(app).post(EVENTS).set(auth(organizer.token)).send({ ...newEvent, organizer: 'spoof@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({ ...newEvent, organizer: organizer.email, participants: [] });
    expect(res.body.event.id).toEqual(expect.any(String));
  });

  it('forbids attendees from creating events (403)', async () => {
    const res = await request(app).post(EVENTS).set(auth(attendee.token)).send(newEvent);
    expect(res.status).toBe(403);
  });

  it('validates the payload (400)', async () => {
    const res = await request(app).post(EVENTS).set(auth(organizer.token)).send({ ...newEvent, time: '25:00' });
    expect(res.status).toBe(400);
  });
});

describe('reading events', () => {
  it('lists events and fetches one by id, 404 for unknown ids', async () => {
    const event = await createEvent();
    const list = await request(app).get(EVENTS).set(auth(attendee.token));
    const one = await request(app).get(`${EVENTS}/${event.id}`).set(auth(attendee.token));
    const missing = await request(app).get(`${EVENTS}/does-not-exist`).set(auth(attendee.token));
    expect(list.body.events).toHaveLength(1);
    expect(one.body.event.id).toBe(event.id);
    expect(missing.status).toBe(404);
  });
});

describe('updating and deleting', () => {
  it('lets the owning organizer update only the fields sent', async () => {
    const event = await createEvent();
    const res = await request(app).put(`${EVENTS}/${event.id}`).set(auth(organizer.token)).send({ time: '19:00' });
    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ ...newEvent, time: '19:00' });
  });

  it('forbids a different organizer from updating or deleting (403)', async () => {
    const event = await createEvent();
    const update = await request(app).put(`${EVENTS}/${event.id}`).set(auth(otherOrganizer.token)).send({ time: '19:00' });
    const remove = await request(app).delete(`${EVENTS}/${event.id}`).set(auth(otherOrganizer.token));
    expect(update.status).toBe(403);
    expect(remove.status).toBe(403);
  });

  it('deletes an event for its owner (204), then 404', async () => {
    const event = await createEvent();
    const remove = await request(app).delete(`${EVENTS}/${event.id}`).set(auth(organizer.token));
    const after = await request(app).get(`${EVENTS}/${event.id}`).set(auth(organizer.token));
    expect(remove.status).toBe(204);
    expect(after.status).toBe(404);
  });
});

describe('registering for events', () => {
  it('registers the caller, sends a confirmation email and rejects duplicates (409)', async () => {
    const sendSpy = jest.spyOn(emailService, 'sendRegistrationEmail').mockResolvedValue();
    const event = await createEvent();

    const first = await request(app).post(`${EVENTS}/${event.id}/register`).set(auth(attendee.token));
    const second = await request(app).post(`${EVENTS}/${event.id}/register`).set(auth(attendee.token));

    expect(first.status).toBe(201);
    expect(first.body.event.participants).toEqual([attendee.email]);
    expect(second.status).toBe(409);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(sendSpy).toHaveBeenCalledWith(attendee.email, expect.objectContaining({ id: event.id }));
    sendSpy.mockRestore();
  });

  it('still succeeds when the email service fails', async () => {
    const sendSpy = jest.spyOn(emailService, 'sendRegistrationEmail').mockRejectedValue(new Error('SMTP down'));
    const event = await createEvent();
    const res = await request(app).post(`${EVENTS}/${event.id}/register`).set(auth(attendee.token));
    expect(res.status).toBe(201);
    sendSpy.mockRestore();
  });
});

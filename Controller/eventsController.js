const AppError = require('../utils/AppError');
const events = require('../Models/eventStore');
const emailService = require('../Services/emailService');

const getEventOr404 = (id) => {
  const event = events.findEvent(id);
  if (!event) throw new AppError(404, 'Event not found');
  return event;
};

// Ownership check: identity comes from the verified JWT, never the request body.
const assertOwner = (event, user) => {
  if (event.organizer !== user.email) throw new AppError(403, 'Only the event organizer can do this');
};

const list = (req, res) => res.json({ events: events.listEvents() });

const getOne = (req, res) => res.json({ event: getEventOr404(req.params.id) });

const create = (req, res) => {
  const { date, time, description } = req.body;
  const event = events.createEvent({ date, time, description, organizer: req.user.email });
  res.status(201).json({ event });
};

const update = (req, res) => {
  const event = getEventOr404(req.params.id);
  assertOwner(event, req.user);
  const { date, time, description } = req.body;
  const changes = Object.fromEntries(
    Object.entries({ date, time, description }).filter(([, v]) => v !== undefined),
  );
  res.json({ event: events.updateEvent(event.id, changes) });
};

const remove = (req, res) => {
  const event = getEventOr404(req.params.id);
  assertOwner(event, req.user);
  events.deleteEvent(event.id);
  res.status(204).end();
};

const register = (req, res) => {
  const event = getEventOr404(req.params.id);
  if (event.participants.includes(req.user.email)) {
    throw new AppError(409, 'You are already registered for this event');
  }
  events.addParticipant(event.id, req.user.email);
  res.status(201).json({ event });
  // Fire-and-forget, after the response has been sent.
  emailService
    .sendRegistrationEmail(req.user.email, event)
    .catch((err) => console.error('Registration email failed:', err.message));
};

module.exports = { list, getOne, create, update, remove, register };

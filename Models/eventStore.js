// In-memory event store, behind the same kind of interface as userStore.
const { randomUUID } = require('crypto');

let events = [];

const listEvents = () => events;
const findEvent = (id) => events.find((e) => e.id === id);

const createEvent = ({ date, time, description, organizer }) => {
  const event = { id: randomUUID(), date, time, description, organizer, participants: [] };
  events.push(event);
  return event;
};

const updateEvent = (id, changes) => {
  const event = findEvent(id);
  Object.assign(event, changes);
  return event;
};

const deleteEvent = (id) => {
  events = events.filter((e) => e.id !== id);
};

const addParticipant = (id, email) => {
  const event = findEvent(id);
  event.participants.push(email);
  return event;
};

const resetEvents = () => {
  events = [];
};

module.exports = { listEvents, findEvent, createEvent, updateEvent, deleteEvent, addParticipant, resetEvents };

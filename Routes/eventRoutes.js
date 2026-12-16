const express = require('express');
const events = require('../Controller/eventsController');
const { authenticate, requireRole } = require('../Middleware/auth');
const { validateEvent } = require('../Middleware/validate');

const router = express.Router();

router.use(authenticate); // every events route needs a valid token

router.get('/', events.list);
router.get('/:id', events.getOne);
router.post('/', requireRole('organizer'), validateEvent(), events.create);
router.put('/:id', requireRole('organizer'), validateEvent(true), events.update);
router.delete('/:id', requireRole('organizer'), events.remove);
router.post('/:id/register', events.register);

module.exports = router;

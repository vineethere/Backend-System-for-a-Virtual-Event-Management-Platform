const express = require('express');
const { register, login } = require('../Controller/authController');
const { validateRegistration, validateLogin } = require('../Middleware/validate');

const router = express.Router();

router.post('/register', validateRegistration, register);
router.post('/login', validateLogin, login);

module.exports = router;

const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

// Sends the registration confirmation. Callers do NOT await this in the
// request path: registration has already succeeded, so a slow or failing
// mail server must not fail the user's request.
const sendRegistrationEmail = async (to, event) => {
  if (!process.env.SMTP_HOST) return; // email disabled (local dev / tests)
  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject: `You're registered: ${event.description}`,
      text: `You are registered for "${event.description}" on ${event.date} at ${event.time}.`,
    });
  } catch (err) {
    console.error(`Email to ${to} failed:`, err.message);
  }
};

module.exports = { sendRegistrationEmail };

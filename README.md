# Virtual Event Management Platform: Backend REST API

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white) ![Express](https://img.shields.io/badge/Express_5-000000?style=flat&logo=express&logoColor=white) ![JWT](https://img.shields.io/badge/JWT-000000?style=flat&logo=jsonwebtokens&logoColor=white) ![Jest](https://img.shields.io/badge/Jest-C21325?style=flat&logo=jest&logoColor=white)

A REST API for running virtual events. It covers registration and login, role-based permissions for organizers and attendees, event CRUD with ownership checks, and attendee registration with an email confirmation.

It is built with Node.js and Express 5. The code is layered (routes → middleware → controllers → stores), and every error goes through a single error handler.

---

## Request flow

```mermaid
flowchart LR
    C([Client]) -->|HTTP| A[app.js]
    A --> R[Routes]
    R --> M1{authenticate<br/>verify Bearer JWT}
    M1 -->|missing / invalid / expired<br/>401| X[errorHandler]
    M1 -->|req.user set| M2{requireRole<br/>organizer?}
    M2 -->|wrong role<br/>403| X
    M2 --> V{validate body}
    V -->|invalid<br/>400| X
    V --> CT[Controller]
    CT -->|not owner 403 · not found 404 · duplicate 409| X
    CT --> S[(In-memory stores)]
    CT --> RES([Response])
    CT -.->|after response,<br/>fire and forget| E[Nodemailer]
    X --> RES
```

Authentication, authorization and validation are separate middlewares. Each one passes failures to the same error handler, so every error has one shape:

```json
{ "error": { "status": 403, "message": "Only the event organizer can do this" } }
```

## API

Base URL: `/api/v1`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Success | Errors |
|---|---|---|---|---|
| `POST` | `/auth/register` | Public | 201 | 400 invalid input, 409 username/email taken |
| `POST` | `/auth/login` | Public | 200 `{ token }` | 400, 401 invalid credentials |
| `GET` | `/events` | Any logged-in user | 200 | 401 |
| `GET` | `/events/:id` | Any logged-in user | 200 | 401, 404 |
| `POST` | `/events` | Organizer | 201 | 400, 401, 403 |
| `PUT` | `/events/:id` | Organizer who owns it | 200 | 400, 401, 403, 404 |
| `DELETE` | `/events/:id` | Organizer who owns it | 204 | 401, 403, 404 |
| `POST` | `/events/:id/register` | Any logged-in user | 201 | 401, 404, 409 already registered |
| `GET` | `/health` | Public | 200 | |

## Project structure

```
server.js       Loads env, checks JWT_SECRET, starts the server
app.js          Builds the Express app (imported by tests without opening a port)
Routes/         URL → middleware chain → controller. No business logic.
Middleware/     authenticate, requireRole, request validation, 404 + error handler
Controller/     Business rules: ownership, duplicates, status codes
Models/         In-memory user and event stores behind small functions
Services/       Email (Nodemailer)
utils/          AppError (an error that carries its HTTP status)
tests/          Supertest integration tests against the real app
```

## Engineering decisions

**bcrypt, not a fast hash.** bcrypt is deliberately slow and salted. Fast hashes such as SHA-256 are built for throughput, which makes brute-forcing cheap.

**JWT, and its trade-off.** Tokens are stateless, so any instance can verify them without shared session storage. The cost is that a token can't be revoked before it expires. Short expiry (`JWT_EXPIRES_IN`, default 1h) limits the damage. The next step would be refresh tokens plus a denylist.

**Identity comes only from the token.** The organizer of a new event, and the ownership check on update and delete, both use `req.user.email` from the verified JWT. Nothing in the request body can claim to be someone else. A test sends a spoofed `organizer` field to prove this.

**401 vs 403.** 401 means "we don't know who you are" (no token, a bad token or an expired one). 403 means "we know who you are, and you can't do this" (wrong role, or not the owner).

**Same error for unknown user and wrong password.** Login doesn't reveal which usernames exist.

**Email is sent after the response.** Registration has already succeeded by then, so a slow or failing mail server can't fail the user's request. Email is skipped when `SMTP_HOST` isn't set.

**In-memory storage is a deliberate limit.** Data doesn't survive a restart and isn't shared across instances. The stores sit behind small functions (`findEvent`, `createEvent`, …), so moving to PostgreSQL or MongoDB only changes `Models/`.

## Running it

```bash
npm install
cp .env.example .env    # set JWT_SECRET; SMTP is optional
npm run dev             # or: npm start
npm test
```

Quick try:

```bash
curl -s -X POST localhost:3000/api/v1/auth/register -H 'Content-Type: application/json' \
  -d '{"username":"olivia","email":"olivia@example.com","password":"password123","role":"organizer"}'
TOKEN=$(curl -s -X POST localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"olivia","password":"password123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s -X POST localhost:3000/api/v1/events -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"date":"2027-01-15","time":"18:30","description":"React Performance Meetup"}'
```

## Tests

There are 22 Jest + Supertest integration tests that run against the real Express app with fresh in-memory stores. They cover:
- validation
- duplicate users and duplicate registrations
- 401 for missing, malformed, invalid and expired tokens
- 403 for the wrong role and for a non-owner
- 404s, malformed JSON
- token-based ownership (including a spoofed `organizer` field)
- registration that still succeeds when the email service fails

## Next steps

- PostgreSQL persistence behind the existing store interface
- Refresh tokens and logout (token denylist)
- Rate limiting on `/auth/login`
- GitHub Actions CI and an OpenAPI spec

---

Built as part of a structured backend engineering program.

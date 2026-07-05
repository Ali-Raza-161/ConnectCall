# ConnectCall – VoIP & Real-Time Communication Platform

Full-stack communication system integrating **Twilio**, **WebRTC**, and **SIP** for voice/video calls and in-app messaging.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Socket.io-client, Twilio Voice SDK |
| Backend | Node.js, Express, Socket.io |
| Database | PostgreSQL (call records, messages, users) |
| VoIP | Twilio Programmable Voice, WebRTC peer-to-peer, SIP bridge |
| Deployment | Linux, Nginx reverse proxy, Let's Encrypt SSL |

## Features

- User registration & JWT authentication
- Real-time in-app messaging (1:1 chat)
- WebRTC voice & video calls (browser-to-browser)
- Twilio PSTN calls (browser ↔ phone number)
- SIP endpoint registration for desk phones / softphones
- Call history & duration logging in PostgreSQL
- Online presence via Socket.io

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Twilio account (Account SID, Auth Token, Phone Number)

### 1. Database

```bash
psql -U postgres -f server/db/schema.sql
```

### 2. Backend

```bash
cd server
cp .env.example .env   # fill in credentials
npm install
npm run dev
```

### 3. Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173

### Docker (optional)

```bash
docker-compose up -d
```

## Project Structure

```
connectcall/
├── client/          React SPA
├── server/          Express API + Socket.io
├── deploy/          Nginx & SSL scripts
├── docker-compose.yml
└── SOLUTION.md      Full architecture & solution document
```

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Get JWT token |
| GET | `/api/users` | List users |
| GET | `/api/calls/history` | Call records |
| POST | `/api/twilio/token` | Twilio client access token |
| POST | `/api/twilio/voice` | Twilio voice webhook (TwiML) |
| GET | `/api/messages/:userId` | Chat history |

## Socket Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `message:send` | client → server | Send chat message |
| `message:receive` | server → client | Deliver message |
| `call:offer` | bidirectional | WebRTC SDP offer |
| `call:answer` | bidirectional | WebRTC SDP answer |
| `call:ice-candidate` | bidirectional | ICE trickle |
| `call:end` | bidirectional | Hang up |
| `presence:update` | server → client | Online/offline status |

## License

MIT

# ConnectCall – Complete Solution Document

## 1. Project Overview

**ConnectCall** is a full-stack VoIP and real-time communication platform that enables:

- Browser-to-browser **WebRTC** voice and video calls
- **Twilio** PSTN integration for calling real phone numbers
- **SIP** endpoint support for desk phones and softphones
- Real-time **in-app messaging** via Socket.io
- Persistent **call records** stored in PostgreSQL

---

## 2. System Architecture

```mermaid
flowchart TB
    subgraph Client["React Client (Browser)"]
        UI[Dashboard UI]
        WC[WebRTC PeerConnection]
        SIO_C[Socket.io Client]
        TW_C[Twilio Voice SDK]
    end

    subgraph Server["Node.js / Express"]
        API[REST API]
        SIO_S[Socket.io Server]
        TW_S[Twilio Webhooks]
        AUTH[JWT Auth]
    end

    subgraph External["External Services"]
        TW[Twilio Cloud]
        STUN[STUN Servers]
        SIP[SIP Trunk / Domain]
    end

    subgraph Data["PostgreSQL"]
        USERS[(users)]
        MSG[(messages)]
        CALLS[(call_records)]
    end

    UI --> API
    UI --> SIO_C
    UI --> WC
    UI --> TW_C
    SIO_C <--> SIO_S
    WC <-- ICE/SDP --> SIO_S
    WC --> STUN
    TW_C --> TW
    API --> AUTH
    API --> USERS
    API --> MSG
    API --> CALLS
    TW_S --> TW
    TW --> TW_S
    SIP --> TW
```

---

## 3. Technology Choices & Rationale

| Component | Choice | Why |
|-----------|--------|-----|
| Frontend | React + Vite | Fast dev, component model, WebRTC browser APIs |
| Backend | Express | Lightweight, middleware ecosystem, Twilio SDK support |
| Real-time | Socket.io | Reliable WebSocket fallback, room-based routing |
| Database | PostgreSQL | ACID compliance for call billing/audit records |
| VoIP (PSTN) | Twilio | Global phone numbers, TwiML, client SDK |
| VoIP (P2P) | WebRTC | Zero server media cost, low latency |
| SIP | Twilio SIP Domain | Bridges legacy phones to web clients |
| Auth | JWT | Stateless, works with REST + Socket.io handshake |
| Deploy | Nginx + Let's Encrypt | Reverse proxy, SSL termination, WebSocket upgrade |

---

## 4. Module Breakdown

### 4.1 Authentication Module
- **Register/Login** with bcrypt password hashing
- JWT issued on success (7-day expiry)
- Socket.io connections authenticated via `handshake.auth.token`

### 4.2 Messaging Module
- 1:1 chat between registered users
- Messages persisted in `messages` table
- Real-time delivery via `message:send` / `message:receive` events
- Chat history loaded via REST `GET /api/messages/:userId`

### 4.3 WebRTC Calling Module
**Signaling flow (via Socket.io):**

```
Caller                          Server                         Callee
  |-- call:initiate ------------>|                              |
  |<-- call:initiated (callId) --|                              |
  |-- call:offer (SDP) --------->|-- call:offer --------------->|
  |                              |<-- call:answer (SDP) --------|
  |<-- call:answer --------------|                              |
  |<=========== ICE candidates (trickle) ======================>|
  |<=========== Media (SRTP direct P2P) =======================>|
  |-- call:end ----------------->|-- call:ended --------------->|
```

- STUN servers used for NAT traversal
- For production behind strict NAT, add TURN server (coturn)
- Call metadata saved to `call_records` with duration on hang-up

### 4.4 Twilio PSTN Module
- **Access Token** generated server-side with VoiceGrant
- TwiML App webhook at `/api/twilio/voice` routes outbound calls
- Status callback updates call record on completion
- Requires: Account SID, API Key/Secret, TwiML App SID, Phone Number

### 4.5 SIP Module
- SIP credentials mapped per user (`sip_registrations` table)
- Twilio SIP Domain or Asterisk/FreePBX as SIP server
- Softphones (Zoiper, Linphone) register with WSS transport
- Inbound SIP calls routed to web client via Twilio `<Dial><Client>`

---

## 5. Database Schema

| Table | Purpose |
|-------|---------|
| `users` | Accounts, display names, optional SIP extension |
| `messages` | Chat messages with sender/receiver FK |
| `call_records` | All calls: type, status, duration, Twilio SID |
| `sip_registrations` | SIP extension credentials per user |

**Call types:** `webrtc`, `twilio`, `sip`  
**Call statuses:** `initiated`, `ringing`, `answered`, `completed`, `missed`, `failed`

---

## 6. API Reference

### Auth
```
POST /api/auth/register  { username, email, password, displayName }
POST /api/auth/login     { email, password }
GET  /api/auth/me        Authorization: Bearer <token>
```

### Users & Messages
```
GET /api/users
GET /api/messages/:userId
```

### Calls
```
GET /api/calls/history
POST /api/twilio/token
POST /api/twilio/call   { phoneNumber: "+923001234567" }
GET  /api/sip/config
```

### Twilio Webhooks (no auth – validate Twilio signature in production)
```
POST /api/twilio/voice
POST /api/twilio/status
```

---

## 7. Socket.io Events

| Event | Payload | Description |
|-------|---------|-------------|
| `message:send` | `{ receiverId, content }` | Send chat message |
| `message:receive` | message object | Incoming message |
| `call:initiate` | `{ calleeId, isVideo }` | Start WebRTC call |
| `call:incoming` | `{ callId, callerId, callerName, isVideo }` | Ring callee |
| `call:offer` | `{ callId, offer }` | SDP offer |
| `call:answer` | `{ callId, answer }` | SDP answer |
| `call:ice-candidate` | `{ targetUserId, candidate }` | ICE trickle |
| `call:end` | `{ callId, targetUserId }` | Hang up |
| `presence:update` | `{ userId, status }` | Online/offline |

---

## 8. Deployment (Linux + Nginx + SSL)

### 8.1 Server Setup
```bash
# Ubuntu 22.04
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx nodejs npm postgresql

# Clone & configure
cd /var/www/connectcall
cp .env.example server/.env   # fill production values

# Database
sudo -u postgres psql -f server/db/schema.sql

# Build frontend
cd client && npm ci && npm run build

# Start backend with PM2
npm ci --prefix server
pm2 start server/src/index.js --name connectcall-api
pm2 save
```

### 8.2 Nginx Configuration
See `deploy/nginx.conf` – key points:
- HTTPS on port 443 (Let's Encrypt)
- `/` serves React static build
- `/api` and `/socket.io` proxied to Node.js on port 5000
- WebSocket upgrade headers for Socket.io

### 8.3 SSL with Certbot
```bash
sudo certbot --nginx -d connectcall.yourdomain.com
```

### 8.4 Twilio Webhook URLs (production)
```
Voice URL:  https://connectcall.yourdomain.com/api/twilio/voice
Status URL: https://connectcall.yourdomain.com/api/twilio/status
```

---

## 9. Security Considerations

1. **JWT secret** – use 256-bit random string in production
2. **Twilio signature validation** – verify `X-Twilio-Signature` on webhooks
3. **HTTPS only** – required for WebRTC `getUserMedia` in production
4. **CORS** – restrict `CLIENT_URL` to your domain
5. **Rate limiting** – add express-rate-limit on auth endpoints
6. **TURN credentials** – time-limited if self-hosting coturn

---

## 10. Testing Checklist

- [ ] Register two users in different browsers
- [ ] Send messages – verify real-time delivery and DB persistence
- [ ] Voice call – verify audio both directions
- [ ] Video call – verify local/remote video streams
- [ ] Reject incoming call – verify caller gets `call:rejected`
- [ ] Call history – verify duration after hang-up
- [ ] Twilio PSTN call – verify outbound call to mobile (with credentials)
- [ ] Online presence – green dot when user connected

---

## 11. Future Enhancements

- Group video calls (SFU with mediasoup or LiveKit)
- End-to-end encryption for messages (Signal protocol)
- Push notifications for missed calls
- Admin dashboard with call analytics
- TURN server for corporate firewall traversal
- Call recording with consent

---

## 12. Project Structure

```
connectcall/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── context/        # Auth & Socket providers
│   │   ├── hooks/          # WebRTC & call logic
│   │   └── services/       # API client
│   └── vite.config.js
├── server/                 # Express backend
│   ├── src/
│   │   ├── routes/         # REST endpoints
│   │   ├── socket/         # Socket.io handlers
│   │   ├── middleware/     # JWT auth
│   │   └── config/         # DB pool
│   └── db/schema.sql
├── deploy/
│   ├── nginx.conf
│   └── ssl-setup.sh
├── docker-compose.yml
├── README.md
└── SOLUTION.md             # This document
```

---

*ConnectCall – Built with React, Node.js, PostgreSQL, Twilio, WebRTC & Socket.io*

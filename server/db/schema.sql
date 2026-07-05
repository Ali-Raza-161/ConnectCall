-- ConnectCall PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100),
  avatar_url TEXT,
  sip_extension VARCHAR(20),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_participants ON messages(sender_id, receiver_id);
CREATE INDEX idx_messages_created ON messages(created_at DESC);

CREATE TYPE call_type AS ENUM ('webrtc', 'twilio', 'sip');
CREATE TYPE call_status AS ENUM ('initiated', 'ringing', 'answered', 'completed', 'missed', 'failed');

CREATE TABLE IF NOT EXISTS call_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  caller_id UUID REFERENCES users(id) ON DELETE SET NULL,
  callee_id UUID REFERENCES users(id) ON DELETE SET NULL,
  external_number VARCHAR(20),
  call_type call_type NOT NULL DEFAULT 'webrtc',
  status call_status NOT NULL DEFAULT 'initiated',
  is_video BOOLEAN DEFAULT FALSE,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  answered_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  twilio_call_sid VARCHAR(64),
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_call_records_caller ON call_records(caller_id);
CREATE INDEX idx_call_records_callee ON call_records(callee_id);
CREATE INDEX idx_call_records_started ON call_records(started_at DESC);

CREATE TABLE IF NOT EXISTS sip_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  extension VARCHAR(20) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  registered_at TIMESTAMPTZ,
  last_seen TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE
);

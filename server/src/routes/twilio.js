import twilio from 'twilio';
import { createCallRecord, endCallByTwilioSid } from './calls.js';

const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_API_KEY,
  TWILIO_API_SECRET,
  TWILIO_TWIML_APP_SID,
  TWILIO_PHONE_NUMBER,
} = process.env;

const client = TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN
  ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
  : null;

export function getTwilioToken(req, res) {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_API_KEY || !TWILIO_API_SECRET) {
    return res.status(503).json({
      error: 'Twilio not configured. Set TWILIO_* env variables.',
    });
  }

  const AccessToken = twilio.jwt.AccessToken;
  const VoiceGrant = AccessToken.VoiceGrant;

  const token = new AccessToken(
    TWILIO_ACCOUNT_SID,
    TWILIO_API_KEY,
    TWILIO_API_SECRET,
    { identity: req.user.username, ttl: 3600 }
  );

  const grant = new VoiceGrant({
    outgoingApplicationSid: TWILIO_TWIML_APP_SID,
    incomingAllow: true,
  });
  token.addGrant(grant);

  res.json({ token: token.toJwt() });
}

export async function twilioVoiceWebhook(req, res) {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();
  const to = req.body.To;
  const from = req.body.From;

  if (to?.startsWith('client:')) {
    response.dial().client(to.replace('client:', ''));
  } else if (to) {
    const dial = response.dial({ callerId: TWILIO_PHONE_NUMBER });
    dial.number(to);
    await createCallRecord({
      callerId: null,
      externalNumber: to,
      callType: 'twilio',
      twilioCallSid: req.body.CallSid,
    });
  } else {
    response.say('ConnectCall. No destination specified.');
  }

  res.type('text/xml');
  res.send(response.toString());
}

export async function twilioStatusCallback(req, res) {
  const { CallSid, CallStatus } = req.body;
  if (CallSid && CallStatus === 'completed') {
    await endCallByTwilioSid(CallSid).catch(() => {});
  }
  res.sendStatus(200);
}

export async function initiatePstnCall(req, res) {
  if (!client) {
    return res.status(503).json({ error: 'Twilio not configured' });
  }

  const { phoneNumber } = req.body;
  if (!phoneNumber) {
    return res.status(400).json({ error: 'phoneNumber is required' });
  }

  try {
    const call = await client.calls.create({
      url: `${req.protocol}://${req.get('host')}/api/twilio/voice`,
      to: phoneNumber,
      from: TWILIO_PHONE_NUMBER,
      statusCallback: `${req.protocol}://${req.get('host')}/api/twilio/status`,
      statusCallbackEvent: ['completed'],
    });

    const record = await createCallRecord({
      callerId: req.user.id,
      externalNumber: phoneNumber,
      callType: 'twilio',
      twilioCallSid: call.sid,
    });

    res.json({ callSid: call.sid, record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export function sipConfig(req, res) {
  res.json({
    domain: process.env.SIP_DOMAIN || 'sip.example.com',
    username: req.user.username,
    extension: req.user.username,
    transport: 'wss',
    note: 'Register softphone with these credentials via SIP over WebSocket',
  });
}

import pool from '../config/db.js';

export async function getCallHistory(req, res) {
  const { rows } = await pool.query(
    `SELECT cr.*,
       cu.display_name AS caller_name,
       ce.display_name AS callee_name
     FROM call_records cr
     LEFT JOIN users cu ON cu.id = cr.caller_id
     LEFT JOIN users ce ON ce.id = cr.callee_id
     WHERE cr.caller_id = $1 OR cr.callee_id = $1
     ORDER BY cr.started_at DESC
     LIMIT 100`,
    [req.user.id]
  );
  res.json(rows);
}

export async function createCallRecord(data) {
  const {
    callerId,
    calleeId,
    externalNumber,
    callType = 'webrtc',
    isVideo = false,
    twilioCallSid,
  } = data;

  const { rows } = await pool.query(
    `INSERT INTO call_records (caller_id, callee_id, external_number, call_type, is_video, twilio_call_sid, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'initiated')
     RETURNING *`,
    [callerId, calleeId, externalNumber, callType, isVideo, twilioCallSid]
  );
  return rows[0];
}

export async function updateCallRecord(id, updates) {
  const fields = [];
  const values = [];
  let i = 1;

  for (const [key, value] of Object.entries(updates)) {
    fields.push(`${key} = $${i++}`);
    values.push(value);
  }
  values.push(id);

  const { rows } = await pool.query(
    `UPDATE call_records SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  return rows[0];
}

export async function endCallRecord(id) {
  const { rows } = await pool.query(
    `UPDATE call_records
     SET status = 'completed',
         ended_at = NOW(),
         duration_seconds = EXTRACT(EPOCH FROM (NOW() - COALESCE(answered_at, started_at)))::INTEGER
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return rows[0];
}

export async function endCallByTwilioSid(callSid) {
  const { rows } = await pool.query(
    `UPDATE call_records
     SET status = 'completed',
         ended_at = NOW(),
         duration_seconds = EXTRACT(EPOCH FROM (NOW() - COALESCE(answered_at, started_at)))::INTEGER
     WHERE twilio_call_sid = $1
     RETURNING *`,
    [callSid]
  );
  return rows[0];
}

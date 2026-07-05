import pool from '../config/db.js';

export async function getMessages(req, res) {
  const { userId } = req.params;
  const { rows } = await pool.query(
    `SELECT m.*, u.display_name AS sender_name
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE (m.sender_id = $1 AND m.receiver_id = $2)
        OR (m.sender_id = $2 AND m.receiver_id = $1)
     ORDER BY m.created_at ASC
     LIMIT 200`,
    [req.user.id, userId]
  );
  res.json(rows);
}

export async function saveMessage(senderId, receiverId, content) {
  const { rows } = await pool.query(
    `INSERT INTO messages (sender_id, receiver_id, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [senderId, receiverId, content]
  );
  return rows[0];
}

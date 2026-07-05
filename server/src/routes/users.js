import pool from '../config/db.js';

export async function listUsers(req, res) {
  const { rows } = await pool.query(
    `SELECT id, username, display_name, avatar_url, sip_extension
     FROM users WHERE id != $1 ORDER BY display_name`,
    [req.user.id]
  );
  res.json(rows);
}

export async function getUser(req, res) {
  const { rows } = await pool.query(
    'SELECT id, username, display_name, avatar_url, sip_extension FROM users WHERE id = $1',
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
}

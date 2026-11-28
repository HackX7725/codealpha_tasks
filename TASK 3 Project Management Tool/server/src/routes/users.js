import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// List / search all team users
router.get('/', authenticateToken, (req, res) => {
  try {
    const { search } = req.query;
    let users;
    if (search) {
      users = db.prepare(`
        SELECT id, email, name, avatar_url, title, role
        FROM users
        WHERE name LIKE ? OR email LIKE ?
        ORDER BY name ASC
      `).all(`%${search}%`, `%${search}%`);
    } else {
      users = db.prepare(`
        SELECT id, email, name, avatar_url, title, role
        FROM users
        ORDER BY name ASC
      `).all();
    }
    return res.json({ users });
  } catch (error) {
    console.error('Fetch users error:', error);
    return res.status(500).json({ error: 'Failed to retrieve users' });
  }
});

export default router;


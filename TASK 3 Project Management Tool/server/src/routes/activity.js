import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get live activity stream
router.get('/', authenticateToken, (req, res) => {
  try {
    const { projectId } = req.query;
    let query = `
      SELECT act.*, u.name as user_name, u.avatar_url as user_avatar, u.title as user_title, p.title as project_title
      FROM activity_logs act
      JOIN users u ON act.user_id = u.id
      JOIN projects p ON act.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      query += ' AND act.project_id = ?';
      params.push(projectId);
    }

    query += ' ORDER BY act.created_at DESC LIMIT 50';

    const activities = db.prepare(query).all(...params);
    return res.json({ activities });
  } catch (error) {
    console.error('Fetch activities error:', error);
    return res.status(500).json({ error: 'Failed to retrieve activity stream' });
  }
});

export default router;


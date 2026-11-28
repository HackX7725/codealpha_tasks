import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// List all request forms (optionally filtered by project)
router.get('/', authenticateToken, (req, res) => {
  try {
    const { projectId } = req.query;
    let requests;
    if (projectId) {
      requests = db.prepare(`
        SELECT r.*, u.name as user_name, u.avatar_url as user_avatar, u.title as user_title
        FROM request_forms r
        JOIN users u ON r.user_id = u.id
        WHERE r.project_id = ?
        ORDER BY r.created_at DESC
      `).all(projectId);
    } else {
      requests = db.prepare(`
        SELECT r.*, u.name as user_name, u.avatar_url as user_avatar, u.title as user_title, p.title as project_title
        FROM request_forms r
        JOIN users u ON r.user_id = u.id
        JOIN projects p ON r.project_id = p.id
        ORDER BY r.created_at DESC
      `).all();
    }
    return res.json({ requests });
  } catch (error) {
    console.error('Fetch requests error:', error);
    return res.status(500).json({ error: 'Failed to retrieve request forms' });
  }
});

// Submit a new request form
router.post('/', authenticateToken, (req, res) => {
  try {
    const { project_id, title, category, priority, description } = req.body;
    if (!project_id || !title || !description) {
      return res.status(400).json({ error: 'Project, title, and description are required' });
    }

    const id = `req-${uuidv4().substring(0, 8)}`;
    const userId = req.user.id;

    db.prepare(`
      INSERT INTO request_forms (id, user_id, project_id, title, category, priority, description, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted')
    `).run(id, userId, project_id, title, category || 'Feature Request', priority || 'Medium', description);

    // Log to activity
    db.prepare(`
      INSERT INTO activity_logs (id, project_id, user_id, action, entity_type, entity_id, details)
      VALUES (?, ?, ?, 'submitted_request', 'request', ?, ?)
    `).run(`act-${uuidv4().substring(0, 8)}`, project_id, userId, id, `Submitted request: "${title}"`);

    const request = db.prepare(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar, u.title as user_title
      FROM request_forms r
      JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `).get(id);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${project_id}`).emit('request_created', { request });
    }

    return res.status(201).json({ request });
  } catch (error) {
    console.error('Create request error:', error);
    return res.status(500).json({ error: 'Failed to create request form' });
  }
});

// Update request status (e.g. Under Review, Approved, Rejected)
router.patch('/:id/status', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    db.prepare('UPDATE request_forms SET status = ? WHERE id = ?').run(status, id);

    const request = db.prepare(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar, u.title as user_title
      FROM request_forms r
      JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `).get(id);

    if (req.app.get('io') && request) {
      req.app.get('io').to(`project:${request.project_id}`).emit('request_updated', { request });
    }

    return res.json({ request });
  } catch (error) {
    console.error('Update request status error:', error);
    return res.status(500).json({ error: 'Failed to update request status' });
  }
});

export default router;


import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get timesheets (optionally filtered by project or user)
router.get('/', authenticateToken, (req, res) => {
  try {
    const { projectId, userId } = req.query;
    let query = `
      SELECT ts.*, u.name as user_name, u.avatar_url as user_avatar, t.title as task_title, p.title as project_title
      FROM timesheets ts
      JOIN users u ON ts.user_id = u.id
      JOIN projects p ON ts.project_id = p.id
      LEFT JOIN tasks t ON ts.task_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      query += ' AND ts.project_id = ?';
      params.push(projectId);
    }
    if (userId) {
      query += ' AND ts.user_id = ?';
      params.push(userId);
    }

    query += ' ORDER BY ts.date DESC, ts.created_at DESC';

    const timesheets = db.prepare(query).all(...params);
    return res.json({ timesheets });
  } catch (error) {
    console.error('Fetch timesheets error:', error);
    return res.status(500).json({ error: 'Failed to retrieve timesheets' });
  }
});

// Log new time entry
router.post('/', authenticateToken, (req, res) => {
  try {
    const { project_id, task_id, hours, description, date, is_billable } = req.body;
    if (!project_id || !hours || !date) {
      return res.status(400).json({ error: 'Project, hours, and date are required' });
    }

    const id = `ts-${uuidv4().substring(0, 8)}`;
    const userId = req.user.id;

    db.prepare(`
      INSERT INTO timesheets (id, user_id, task_id, project_id, hours, description, date, is_billable)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, userId, task_id || null, project_id, parseFloat(hours), description || '', date, is_billable !== undefined ? (is_billable ? 1 : 0) : 1);

    // Log to activity
    db.prepare(`
      INSERT INTO activity_logs (id, project_id, user_id, action, entity_type, entity_id, details)
      VALUES (?, ?, ?, 'logged_time', 'timesheet', ?, ?)
    `).run(`act-${uuidv4().substring(0, 8)}`, project_id, userId, id, `Logged ${hours}h: "${description || 'Work session'}"`);

    const timesheet = db.prepare(`
      SELECT ts.*, u.name as user_name, u.avatar_url as user_avatar, t.title as task_title, p.title as project_title
      FROM timesheets ts
      JOIN users u ON ts.user_id = u.id
      JOIN projects p ON ts.project_id = p.id
      LEFT JOIN tasks t ON ts.task_id = t.id
      WHERE ts.id = ?
    `).get(id);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${project_id}`).emit('timesheet_logged', { timesheet });
    }

    return res.status(201).json({ timesheet });
  } catch (error) {
    console.error('Log time error:', error);
    return res.status(500).json({ error: 'Failed to log timesheet' });
  }
});

// Delete timesheet entry
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM timesheets WHERE id = ?').run(id);
    return res.json({ success: true, id });
  } catch (error) {
    console.error('Delete timesheet error:', error);
    return res.status(500).json({ error: 'Failed to delete timesheet' });
  }
});

export default router;


import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Add new column to project
router.post('/', authenticateToken, (req, res) => {
  try {
    const { project_id, title, color } = req.body;
    if (!project_id || !title) {
      return res.status(400).json({ error: 'project_id and title are required' });
    }

    const maxPos = db.prepare('SELECT MAX(position) as maxPos FROM columns WHERE project_id = ?').get(project_id);
    const position = (maxPos && maxPos.maxPos !== null) ? maxPos.maxPos + 1 : 0;

    const id = `col-${uuidv4().substring(0, 8)}`;
    db.prepare(`
      INSERT INTO columns (id, project_id, title, position, color)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, project_id, title, position, color || '#4C4DDC');

    const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(id);

    // Notify project room if io is available
    if (req.app.get('io')) {
      req.app.get('io').to(`project:${project_id}`).emit('column_created', { column });
    }

    return res.status(201).json({ column });
  } catch (error) {
    console.error('Create column error:', error);
    return res.status(500).json({ error: 'Failed to create column' });
  }
});

// Update column (title or color)
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { title, color } = req.body;
    const colId = req.params.id;

    db.prepare(`
      UPDATE columns
      SET title = COALESCE(?, title),
          color = COALESCE(?, color)
      WHERE id = ?
    `).run(title, color, colId);

    const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(colId);

    if (req.app.get('io') && column) {
      req.app.get('io').to(`project:${column.project_id}`).emit('column_updated', { column });
    }

    return res.json({ column });
  } catch (error) {
    console.error('Update column error:', error);
    return res.status(500).json({ error: 'Failed to update column' });
  }
});

// Delete column
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const colId = req.params.id;
    const col = db.prepare('SELECT * FROM columns WHERE id = ?').get(colId);
    if (!col) {
      return res.status(404).json({ error: 'Column not found' });
    }

    db.prepare('DELETE FROM columns WHERE id = ?').run(colId);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${col.project_id}`).emit('column_deleted', { columnId: colId });
    }

    return res.json({ success: true, columnId: colId });
  } catch (error) {
    console.error('Delete column error:', error);
    return res.status(500).json({ error: 'Failed to delete column' });
  }
});

export default router;


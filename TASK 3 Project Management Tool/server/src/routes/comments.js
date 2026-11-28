import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router({ mergeParams: true });

// Get task comments
router.get('/', authenticateToken, (req, res) => {
  try {
    const { taskId } = req.params;

    const comments = db.prepare(`
      SELECT c.*, u.name as user_name, u.avatar_url as user_avatar, u.email as user_email, u.title as user_title
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `).all(taskId);

    return res.json({ comments });
  } catch (error) {
    console.error('Fetch comments error:', error);
    return res.status(500).json({ error: 'Failed to retrieve comments' });
  }
});

// Add comment
router.post('/', authenticateToken, (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content cannot be empty' });
    }

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const commentId = `c-${uuidv4().substring(0, 8)}`;
    db.prepare(`
      INSERT INTO comments (id, task_id, user_id, content)
      VALUES (?, ?, ?, ?)
    `).run(commentId, taskId, userId, content.trim());

    const comment = db.prepare(`
      SELECT c.*, u.name as user_name, u.avatar_url as user_avatar, u.email as user_email, u.title as user_title
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(commentId);

    // Send notifications to assignee or creator if they are not the commenter
    const recipientIds = new Set();
    if (task.assignee_id && task.assignee_id !== userId) recipientIds.add(task.assignee_id);
    if (task.creator_id && task.creator_id !== userId) recipientIds.add(task.creator_id);

    const commenter = db.prepare('SELECT name FROM users WHERE id = ?').get(userId);
    const commenterName = commenter ? commenter.name : 'A team member';

    for (const recipientId of recipientIds) {
      const notifId = `n-${uuidv4().substring(0, 8)}`;
      const message = `${commenterName} commented on "${task.title}": "${content.slice(0, 60)}${content.length > 60 ? '...' : ''}"`;
      
      db.prepare(`
        INSERT INTO notifications (id, user_id, actor_id, type, message, entity_type, entity_id)
        VALUES (?, ?, ?, 'comment_added', ?, 'task', ?)
      `).run(notifId, recipientId, userId, message, taskId);

      if (req.app.get('io')) {
        req.app.get('io').to(`user:${recipientId}`).emit('new_notification', {
          id: notifId,
          user_id: recipientId,
          actor_id: userId,
          type: 'comment_added',
          message,
          entity_id: taskId,
          is_read: 0,
          created_at: new Date().toISOString()
        });
      }
    }

    // Broadcast real-time comment to project room
    if (req.app.get('io')) {
      req.app.get('io').to(`project:${task.project_id}`).emit('comment_added', {
        taskId,
        comment
      });
    }

    return res.status(201).json({ comment });
  } catch (error) {
    console.error('Create comment error:', error);
    return res.status(500).json({ error: 'Failed to create comment' });
  }
});

export default router;


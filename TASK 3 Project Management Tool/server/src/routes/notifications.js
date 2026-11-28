import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// List notifications for current user
router.get('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const notifications = db.prepare(`
      SELECT n.*, u.name as actor_name, u.avatar_url as actor_avatar
      FROM notifications n
      LEFT JOIN users u ON n.actor_id = u.id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC
      LIMIT 50
    `).all(userId);

    const unreadCount = db.prepare(`
      SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0
    `).get(userId);

    return res.json({ notifications, unread_count: unreadCount ? unreadCount.count : 0 });
  } catch (error) {
    console.error('Fetch notifications error:', error);
    return res.status(500).json({ error: 'Failed to retrieve notifications' });
  }
});

// Mark single notification as read
router.patch('/:id/read', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    db.prepare(`
      UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?
    `).run(id, userId);

    return res.json({ success: true, id });
  } catch (error) {
    console.error('Mark read error:', error);
    return res.status(500).json({ error: 'Failed to update notification' });
  }
});

// Mark all notifications as read
router.patch('/read-all', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    db.prepare(`
      UPDATE notifications SET is_read = 1 WHERE user_id = ?
    `).run(userId);

    return res.json({ success: true });
  } catch (error) {
    console.error('Mark all read error:', error);
    return res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
});

export default router;


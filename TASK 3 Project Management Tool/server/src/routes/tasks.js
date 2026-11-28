import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Helper to fetch full task details
function getFullTask(taskId) {
  const task = db.prepare(`
    SELECT t.*,
      u_assignee.name as assignee_name, u_assignee.avatar_url as assignee_avatar, u_assignee.email as assignee_email,
      u_creator.name as creator_name, u_creator.avatar_url as creator_avatar
    FROM tasks t
    LEFT JOIN users u_assignee ON t.assignee_id = u_assignee.id
    JOIN users u_creator ON t.creator_id = u_creator.id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return null;

  const checklists = db.prepare('SELECT * FROM task_checklists WHERE task_id = ? ORDER BY position ASC').all(taskId);
  const commentCount = db.prepare('SELECT COUNT(*) as count FROM comments WHERE task_id = ?').get(taskId);

  let tags = [];
  try {
    tags = JSON.parse(task.tags || '[]');
  } catch (e) {
    tags = [];
  }

  return {
    ...task,
    tags,
    checklists,
    comments_count: commentCount ? commentCount.count : 0
  };
}

// Get all tasks assigned to current user across all projects
router.get('/my', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const rawTasks = db.prepare(`
      SELECT t.*,
        u_assignee.name as assignee_name, u_assignee.avatar_url as assignee_avatar, u_assignee.email as assignee_email,
        u_creator.name as creator_name, u_creator.avatar_url as creator_avatar,
        p.title as project_title
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN users u_assignee ON t.assignee_id = u_assignee.id
      JOIN users u_creator ON t.creator_id = u_creator.id
      WHERE t.assignee_id = ? OR t.creator_id = ?
      ORDER BY t.created_at DESC
    `).all(userId, userId);

    const tasks = rawTasks.map((t) => {
      let tags = [];
      try {
        tags = JSON.parse(t.tags || '[]');
      } catch (e) {
        tags = [];
      }
      return {
        ...t,
        tags,
      };
    });

    return res.json({ tasks });
  } catch (error) {
    console.error('Fetch my tasks error:', error);
    return res.status(500).json({ error: 'Failed to retrieve tasks' });
  }
});

// Toggle Star
router.patch('/:id/star', authenticateToken, (req, res) => {
  try {
    const taskId = req.params.id;
    const task = db.prepare('SELECT is_starred, project_id FROM tasks WHERE id = ?').get(taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const newStar = task.is_starred ? 0 : 1;
    db.prepare('UPDATE tasks SET is_starred = ? WHERE id = ?').run(newStar, taskId);

    const fullTask = getFullTask(taskId);
    if (req.app.get('io')) {
      req.app.get('io').to(`project:${task.project_id}`).emit('task_updated', { task: fullTask });
    }
    return res.json({ task: fullTask });
  } catch (error) {
    console.error('Star task error:', error);
    return res.status(500).json({ error: 'Failed to star task' });
  }
});

// Create new task
router.post('/', authenticateToken, (req, res) => {
  try {
    let {
      project_id, column_id, title, description, priority, phase,
      assignee_id, due_date, start_date, tags, progress
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    // Auto-resolve project_id if omitted
    if (!project_id) {
      const userProject = db.prepare(`
        SELECT p.id FROM projects p
        LEFT JOIN project_members pm ON p.id = pm.project_id
        WHERE p.owner_id = ? OR pm.user_id = ?
        ORDER BY p.updated_at DESC LIMIT 1
      `).get(req.user.id, req.user.id);

      if (userProject) {
        project_id = userProject.id;
      } else {
        const fallbackProject = db.prepare('SELECT id FROM projects ORDER BY created_at ASC LIMIT 1').get();
        if (fallbackProject) project_id = fallbackProject.id;
      }
    }

    if (!project_id) {
      return res.status(400).json({ error: 'No workspace project found to add task to' });
    }

    // Auto-resolve column_id if omitted
    if (!column_id) {
      const defaultCol = db.prepare('SELECT id FROM columns WHERE project_id = ? ORDER BY position ASC LIMIT 1').get(project_id);
      if (defaultCol) {
        column_id = defaultCol.id;
      }
    }

    if (!column_id) {
      return res.status(400).json({ error: 'No column found for this project' });
    }

    const maxPos = db.prepare('SELECT MAX(position) as maxPos FROM tasks WHERE column_id = ?').get(column_id);
    const position = (maxPos && maxPos.maxPos !== null) ? maxPos.maxPos + 1 : 0;

    const taskId = `task-${uuidv4().substring(0, 8)}`;
    const creatorId = req.user.id;

    db.prepare(`
      INSERT INTO tasks (
        id, project_id, column_id, title, description, priority, phase,
        assignee_id, creator_id, due_date, start_date, progress, tags, position
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      taskId,
      project_id,
      column_id,
      title,
      description || '',
      priority || 'Medium',
      phase || 'General',
      assignee_id || null,
      creatorId,
      due_date || null,
      start_date || null,
      progress || 0,
      JSON.stringify(tags || []),
      position
    );

    // If assigned to someone else, generate notification
    if (assignee_id && assignee_id !== creatorId) {
      const notifId = `n-${uuidv4().substring(0, 8)}`;
      const creator = db.prepare('SELECT name FROM users WHERE id = ?').get(creatorId);
      const msg = `${creator ? creator.name : 'A team member'} assigned you to "${title}"`;
      db.prepare(`
        INSERT INTO notifications (id, user_id, actor_id, type, message, entity_type, entity_id)
        VALUES (?, ?, ?, 'task_assigned', ?, 'task', ?)
      `).run(notifId, assignee_id, creatorId, msg, taskId);

      if (req.app.get('io')) {
        req.app.get('io').to(`user:${assignee_id}`).emit('new_notification', {
          id: notifId,
          user_id: assignee_id,
          actor_id: creatorId,
          type: 'task_assigned',
          message: msg,
          entity_id: taskId,
          is_read: 0,
          created_at: new Date().toISOString()
        });
      }
    }

    const fullTask = getFullTask(taskId);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${project_id}`).emit('task_created', { task: fullTask });
    }

    return res.status(201).json({ task: fullTask });
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update task details
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const taskId = req.params.id;
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const {
      title, description, priority, phase, assignee_id,
      due_date, start_date, progress, tags, column_id
    } = req.body;

    const formattedTags = tags ? JSON.stringify(tags) : existing.tags;

    db.prepare(`
      UPDATE tasks
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          priority = COALESCE(?, priority),
          phase = COALESCE(?, phase),
          assignee_id = CASE WHEN ? IS NOT NULL THEN ? ELSE assignee_id END,
          column_id = COALESCE(?, column_id),
          due_date = COALESCE(?, due_date),
          start_date = COALESCE(?, start_date),
          progress = COALESCE(?, progress),
          tags = COALESCE(?, tags),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title, description, priority, phase,
      assignee_id, assignee_id,
      column_id,
      due_date, start_date, progress, formattedTags,
      taskId
    );

    // If new assignee added and different from old
    if (assignee_id && assignee_id !== existing.assignee_id && assignee_id !== req.user.id) {
      const notifId = `n-${uuidv4().substring(0, 8)}`;
      const updater = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id);
      const msg = `${updater ? updater.name : 'A team member'} assigned you to "${title || existing.title}"`;
      db.prepare(`
        INSERT INTO notifications (id, user_id, actor_id, type, message, entity_type, entity_id)
        VALUES (?, ?, ?, 'task_assigned', ?, 'task', ?)
      `).run(notifId, assignee_id, req.user.id, msg, taskId);

      if (req.app.get('io')) {
        req.app.get('io').to(`user:${assignee_id}`).emit('new_notification', {
          id: notifId,
          user_id: assignee_id,
          actor_id: req.user.id,
          type: 'task_assigned',
          message: msg,
          entity_id: taskId,
          is_read: 0,
          created_at: new Date().toISOString()
        });
      }
    }

    const fullTask = getFullTask(taskId);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${existing.project_id}`).emit('task_updated', { task: fullTask });
    }

    return res.json({ task: fullTask });
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({ error: 'Failed to update task' });
  }
});

// Drag and drop task move (within or across columns)
router.put('/:id/move', authenticateToken, (req, res) => {
  try {
    const taskId = req.params.id;
    const { destination_column_id, destination_position } = req.body;

    if (!destination_column_id || destination_position === undefined) {
      return res.status(400).json({ error: 'destination_column_id and destination_position are required' });
    }

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const sourceColId = task.column_id;
    const destColId = destination_column_id;
    const targetPos = parseInt(destination_position, 10);

    const destCol = db.prepare('SELECT title FROM columns WHERE id = ?').get(destColId);

    // If moving to 'Completed', auto set progress to 100
    let autoProgress = task.progress;
    if (destCol && destCol.title.toLowerCase() === 'completed') {
      autoProgress = 100;
    }

    db.transaction(() => {
      // 1. Shift tasks in source column down
      db.prepare(`
        UPDATE tasks
        SET position = position - 1
        WHERE column_id = ? AND position > ?
      `).run(sourceColId, task.position);

      // 2. Shift tasks in destination column up to make room
      db.prepare(`
        UPDATE tasks
        SET position = position + 1
        WHERE column_id = ? AND position >= ?
      `).run(destColId, targetPos);

      // 3. Update current task
      db.prepare(`
        UPDATE tasks
        SET column_id = ?, position = ?, progress = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(destColId, targetPos, autoProgress, taskId);
    })();

    const fullTask = getFullTask(taskId);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${task.project_id}`).emit('task_moved', {
        taskId,
        sourceColumnId: sourceColId,
        destinationColumnId: destColId,
        destinationPosition: targetPos,
        task: fullTask
      });
    }

    return res.json({ task: fullTask });
  } catch (error) {
    console.error('Move task error:', error);
    return res.status(500).json({ error: 'Failed to move task' });
  }
});

// Delete task
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const taskId = req.params.id;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);

    if (req.app.get('io')) {
      req.app.get('io').to(`project:${task.project_id}`).emit('task_deleted', { taskId, projectId: task.project_id });
    }

    return res.json({ success: true, taskId });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ error: 'Failed to delete task' });
  }
});

// Add checklist item to task
router.post('/:id/checklists', authenticateToken, (req, res) => {
  try {
    const taskId = req.params.id;
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title required' });

    const maxPos = db.prepare('SELECT MAX(position) as maxPos FROM task_checklists WHERE task_id = ?').get(taskId);
    const position = (maxPos && maxPos.maxPos !== null) ? maxPos.maxPos + 1 : 0;

    const id = `chk-${uuidv4().substring(0, 8)}`;
    db.prepare(`
      INSERT INTO task_checklists (id, task_id, title, is_completed, position)
      VALUES (?, ?, ?, 0, ?)
    `).run(id, taskId, title, position);

    const checklist = db.prepare('SELECT * FROM task_checklists WHERE id = ?').get(id);
    const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(taskId);

    if (req.app.get('io') && task) {
      req.app.get('io').to(`project:${task.project_id}`).emit('checklist_updated', { taskId });
    }

    return res.status(201).json({ checklist });
  } catch (error) {
    console.error('Add checklist error:', error);
    return res.status(500).json({ error: 'Failed to add checklist item' });
  }
});

// Toggle / update checklist item
router.put('/:id/checklists/:checklistId', authenticateToken, (req, res) => {
  try {
    const { checklistId, id: taskId } = req.params;
    const { is_completed, title } = req.body;

    db.prepare(`
      UPDATE task_checklists
      SET is_completed = COALESCE(?, is_completed),
          title = COALESCE(?, title)
      WHERE id = ?
    `).run(is_completed !== undefined ? (is_completed ? 1 : 0) : null, title, checklistId);

    // Auto-update task progress percentage based on completed checklist items
    const allItems = db.prepare('SELECT is_completed FROM task_checklists WHERE task_id = ?').all(taskId);
    if (allItems.length > 0) {
      const completed = allItems.filter(i => i.is_completed === 1).length;
      const progressPercent = Math.round((completed / allItems.length) * 100);
      db.prepare('UPDATE tasks SET progress = ? WHERE id = ?').run(progressPercent, taskId);
    }

    const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(taskId);
    const updatedTask = getFullTask(taskId);

    if (req.app.get('io') && task) {
      req.app.get('io').to(`project:${task.project_id}`).emit('task_updated', { task: updatedTask });
    }

    return res.json({ task: updatedTask });
  } catch (error) {
    console.error('Update checklist error:', error);
    return res.status(500).json({ error: 'Failed to update checklist' });
  }
});

export default router;


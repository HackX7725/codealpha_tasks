import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// List all projects current user belongs to or owns
router.get('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    let projects = db.prepare(`
      SELECT DISTINCT p.*, u.name as owner_name, u.avatar_url as owner_avatar,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) as members_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks t JOIN columns c ON t.column_id = c.id WHERE t.project_id = p.id AND c.title = 'Completed') as completed_tasks
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE p.owner_id = ? OR pm.user_id = ?
      ORDER BY p.updated_at DESC
    `).all(userId, userId);

    // Fallback: If user has no projects yet, auto-enroll into default workspace project
    if (projects.length === 0) {
      const defaultProj = db.prepare('SELECT id FROM projects ORDER BY created_at ASC LIMIT 1').get();
      if (defaultProj) {
        db.prepare(`
          INSERT OR IGNORE INTO project_members (id, project_id, user_id, role)
          VALUES (?, ?, ?, 'Member')
        `).run(`pm-${uuidv4().substring(0, 8)}`, defaultProj.id, userId);

        projects = db.prepare(`
          SELECT DISTINCT p.*, u.name as owner_name, u.avatar_url as owner_avatar,
            (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) as members_count,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
            (SELECT COUNT(*) FROM tasks t JOIN columns c ON t.column_id = c.id WHERE t.project_id = p.id AND c.title = 'Completed') as completed_tasks
          FROM projects p
          JOIN users u ON p.owner_id = u.id
          LEFT JOIN project_members pm ON p.id = pm.project_id
          WHERE p.owner_id = ? OR pm.user_id = ?
          ORDER BY p.updated_at DESC
        `).all(userId, userId);
      }
    }

    return res.json({ projects });
  } catch (error) {
    console.error('Fetch projects error:', error);
    return res.status(500).json({ error: 'Failed to retrieve projects' });
  }
});

// Create new project
router.post('/', authenticateToken, (req, res) => {
  try {
    const { title, description, category, health } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Project title is required' });
    }

    const projectId = `proj-${uuidv4().substring(0, 8)}`;
    const userId = req.user.id;

    // Insert project
    db.prepare(`
      INSERT INTO projects (id, title, description, category, health, owner_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(projectId, title, description || '', category || 'Portfolios', health || 'On track', userId);

    // Add owner as member
    db.prepare(`
      INSERT INTO project_members (id, project_id, user_id, role)
      VALUES (?, ?, ?, 'Owner')
    `).run(`pm-${uuidv4().substring(0, 8)}`, projectId, userId);

    // Auto-create default columns: To Do, In Progress, Review, Completed
    const defaultCols = [
      { id: `col-${uuidv4().substring(0, 8)}`, title: 'To Do', pos: 0, color: '#6B7280' },
      { id: `col-${uuidv4().substring(0, 8)}`, title: 'In Progress', pos: 1, color: '#4C4DDC' },
      { id: `col-${uuidv4().substring(0, 8)}`, title: 'Review', pos: 2, color: '#EAB308' },
      { id: `col-${uuidv4().substring(0, 8)}`, title: 'Completed', pos: 3, color: '#10B981' }
    ];

    const insertCol = db.prepare(`
      INSERT INTO columns (id, project_id, title, position, color)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const c of defaultCols) {
      insertCol.run(c.id, projectId, c.title, c.pos, c.color);
    }

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    return res.status(201).json({ project });
  } catch (error) {
    console.error('Create project error:', error);
    return res.status(500).json({ error: 'Failed to create project' });
  }
});

// Get Project Details (with Columns, Tasks, Members, and Checklists)
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const projectId = req.params.id;

    const project = db.prepare(`
      SELECT p.*, u.name as owner_name, u.email as owner_email, u.avatar_url as owner_avatar
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      WHERE p.id = ?
    `).get(projectId);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Members
    const members = db.prepare(`
      SELECT u.id, u.name, u.email, u.avatar_url, u.title, pm.role, pm.joined_at
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = ?
    `).all(projectId);

    // Columns
    const columns = db.prepare(`
      SELECT * FROM columns WHERE project_id = ? ORDER BY position ASC
    `).all(projectId);

    // Tasks
    const rawTasks = db.prepare(`
      SELECT t.*,
        u_assignee.name as assignee_name, u_assignee.avatar_url as assignee_avatar, u_assignee.email as assignee_email,
        u_creator.name as creator_name, u_creator.avatar_url as creator_avatar
      FROM tasks t
      LEFT JOIN users u_assignee ON t.assignee_id = u_assignee.id
      JOIN users u_creator ON t.creator_id = u_creator.id
      WHERE t.project_id = ?
      ORDER BY t.position ASC
    `).all(projectId);

    // Checklists & Comments count for each task
    const checklists = db.prepare(`
      SELECT c.* FROM task_checklists c
      JOIN tasks t ON c.task_id = t.id
      WHERE t.project_id = ?
      ORDER BY c.position ASC
    `).all(projectId);

    const commentCounts = db.prepare(`
      SELECT c.task_id, COUNT(*) as count
      FROM comments c
      JOIN tasks t ON c.task_id = t.id
      WHERE t.project_id = ?
      GROUP BY c.task_id
    `).all(projectId);

    const commentCountMap = {};
    for (const cc of commentCounts) {
      commentCountMap[cc.task_id] = cc.count;
    }

    const tasks = rawTasks.map(task => {
      let parsedTags = [];
      try {
        parsedTags = JSON.parse(task.tags || '[]');
      } catch (e) {
        parsedTags = [];
      }

      const taskChecklists = checklists.filter(chk => chk.task_id === task.id);

      return {
        ...task,
        tags: parsedTags,
        checklists: taskChecklists,
        comments_count: commentCountMap[task.id] || 0
      };
    });

    return res.json({ project, members, columns, tasks });
  } catch (error) {
    console.error('Fetch project detail error:', error);
    return res.status(500).json({ error: 'Failed to retrieve project details' });
  }
});

// Update project
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { title, description, category, health } = req.body;
    const projectId = req.params.id;

    db.prepare(`
      UPDATE projects
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          category = COALESCE(?, category),
          health = COALESCE(?, health),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(title, description, category, health, projectId);

    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

    if (req.app.get('io') && updated) {
      req.app.get('io').to(`project:${projectId}`).emit('project_updated', { project: updated });
    }

    return res.json({ project: updated });
  } catch (error) {
    console.error('Update project error:', error);
    return res.status(500).json({ error: 'Failed to update project' });
  }
});

// Add member to project
router.post('/:id/members', authenticateToken, (req, res) => {
  try {
    const projectId = req.params.id;
    const { user_id, role } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const existing = db.prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, user_id);
    if (existing) {
      return res.status(409).json({ error: 'User is already a member of this project' });
    }

    const memberId = `pm-${uuidv4().substring(0, 8)}`;
    db.prepare(`
      INSERT INTO project_members (id, project_id, user_id, role)
      VALUES (?, ?, ?, ?)
    `).run(memberId, projectId, user_id, role || 'Member');

    const memberUser = db.prepare(`
      SELECT u.id, u.name, u.email, u.avatar_url, u.title, pm.role, pm.joined_at
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.id = ?
    `).get(memberId);

    return res.status(201).json({ member: memberUser });
  } catch (error) {
    console.error('Add member error:', error);
    return res.status(500).json({ error: 'Failed to add project member' });
  }
});

export default router;


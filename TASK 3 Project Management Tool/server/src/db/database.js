import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../../taskmanly.db');

export const db = new Database(dbPath);

// Enable foreign keys and WAL mode for better concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      title TEXT,
      role TEXT DEFAULT 'Member',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT DEFAULT 'Portfolios',
      health TEXT DEFAULT 'On track',
      owner_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_members (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT DEFAULT 'Member',
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(project_id, user_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS columns (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      position INTEGER NOT NULL,
      color TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      column_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT DEFAULT 'Medium', -- Urgent, High, Medium, Low
      phase TEXT DEFAULT 'General',    -- Kickoff, Research, Wireframing, Visual Design, Prototyping
      assignee_id TEXT,
      creator_id TEXT NOT NULL,
      due_date TEXT,
      start_date TEXT,
      progress INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',          -- JSON array of tags
      position INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE,
      FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS task_checklists (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      title TEXT NOT NULL,
      is_completed INTEGER DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      actor_id TEXT,
      type TEXT NOT NULL,              -- task_assigned, comment_added, status_changed
      message TEXT NOT NULL,
      entity_type TEXT DEFAULT 'task',
      entity_id TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS request_forms (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,          -- Bug Report, Feature Request, Asset Request, General
      priority TEXT DEFAULT 'Medium',  -- Urgent, High, Medium, Low
      description TEXT NOT NULL,
      status TEXT DEFAULT 'Submitted', -- Submitted, Under Review, Approved, Rejected
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS timesheets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      task_id TEXT,
      project_id TEXT NOT NULL,
      hours REAL NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      is_billable INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  try {
    db.exec(`ALTER TABLE tasks ADD COLUMN is_starred INTEGER DEFAULT 0;`);
  } catch (e) {
    // Column already exists
  }

  seedData();
  seedExtraData();
}

function seedData() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount.count > 0) return;

  const defaultPasswordHash = bcrypt.hashSync('password123', 10);

  const users = [
    {
      id: 'u-alex',
      email: 'alex@taskmanly.com',
      name: 'Alex Morgan',
      password_hash: defaultPasswordHash,
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      title: 'Lead Product Designer',
      role: 'Admin'
    },
    {
      id: 'u-sarah',
      email: 'sarah@taskmanly.com',
      name: 'Sarah Connor',
      password_hash: defaultPasswordHash,
      avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      title: 'Principal Product Manager',
      role: 'Member'
    },
    {
      id: 'u-david',
      email: 'david@taskmanly.com',
      name: 'David Miller',
      password_hash: defaultPasswordHash,
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      title: 'Senior Frontend Engineer',
      role: 'Member'
    },
    {
      id: 'u-emma',
      email: 'emma@taskmanly.com',
      name: 'Emma Watson',
      password_hash: defaultPasswordHash,
      avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      title: 'UX Researcher & QA',
      role: 'Member'
    }
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, name, password_hash, avatar_url, title, role)
    VALUES (@id, @email, @name, @password_hash, @avatar_url, @title, @role)
  `);

  for (const user of users) {
    insertUser.run(user);
  }

  // Seed Project
  const projectId = 'proj-fintech';
  db.prepare(`
    INSERT INTO projects (id, title, description, category, health, owner_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    projectId,
    'Fintech Mobile App 3.0',
    'Comprehensive redesign and development of our primary mobile banking platform with real-time analytics, instant transfers, and biometric authentication.',
    'Portfolios',
    'On track',
    'u-alex'
  );

  // Add Project Members
  const insertMember = db.prepare(`
    INSERT INTO project_members (id, project_id, user_id, role)
    VALUES (?, ?, ?, ?)
  `);

  insertMember.run('pm-1', projectId, 'u-alex', 'Owner');
  insertMember.run('pm-2', projectId, 'u-sarah', 'Member');
  insertMember.run('pm-3', projectId, 'u-david', 'Member');
  insertMember.run('pm-4', projectId, 'u-emma', 'Member');

  // Seed Columns
  const cols = [
    { id: 'col-todo', title: 'To Do', position: 0, color: '#6B7280' },
    { id: 'col-inprogress', title: 'In Progress', position: 1, color: '#4C4DDC' },
    { id: 'col-review', title: 'Review', position: 2, color: '#EAB308' },
    { id: 'col-completed', title: 'Completed', position: 3, color: '#10B981' }
  ];

  const insertCol = db.prepare(`
    INSERT INTO columns (id, project_id, title, position, color)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const col of cols) {
    insertCol.run(col.id, projectId, col.title, col.position, col.color);
  }

  // Seed Tasks
  const tasks = [
    {
      id: 'task-1',
      project_id: projectId,
      column_id: 'col-completed',
      title: 'Stakeholder Kickoff & Requirement Workshop',
      description: 'Host alignment workshop with executive stakeholders, compliance officers, and tech leads to lock down scope for Q4.',
      priority: 'High',
      phase: 'Kickoff',
      assignee_id: 'u-sarah',
      creator_id: 'u-alex',
      due_date: '2026-10-18',
      start_date: '2026-10-12',
      progress: 100,
      tags: JSON.stringify(['Strategy', 'Kickoff']),
      position: 0
    },
    {
      id: 'task-2',
      project_id: projectId,
      column_id: 'col-completed',
      title: 'User Persona Interviews (15 Participants)',
      description: 'Conducted 45-minute remote interview sessions with active retail banking users to discover pain points around transaction clarity.',
      priority: 'Medium',
      phase: 'Research & Interviews',
      assignee_id: 'u-emma',
      creator_id: 'u-alex',
      due_date: '2026-10-24',
      start_date: '2026-10-16',
      progress: 100,
      tags: JSON.stringify(['Research', 'Interviews']),
      position: 1
    },
    {
      id: 'task-3',
      project_id: projectId,
      column_id: 'col-review',
      title: 'Low-Fidelity Wireframes for Transfer Flow',
      description: 'Create interactive grayscale wireframes demonstrating 3-step KYC verification and quick biometric authentication.',
      priority: 'High',
      phase: 'Wireframing',
      assignee_id: 'u-alex',
      creator_id: 'u-sarah',
      due_date: '2026-11-03',
      start_date: '2026-10-25',
      progress: 85,
      tags: JSON.stringify(['UI/UX', 'Wireframes']),
      position: 0
    },
    {
      id: 'task-4',
      project_id: projectId,
      column_id: 'col-inprogress',
      title: 'Dark & Light Theme Color Tokens & UI Kit',
      description: 'Define Tailwind color palettes, font scales with SF Pro Display / Inter, and accessible WCAG AAA contrast ratios.',
      priority: 'Urgent',
      phase: 'Visual Design System',
      assignee_id: 'u-alex',
      creator_id: 'u-alex',
      due_date: '2026-11-06',
      start_date: '2026-10-28',
      progress: 60,
      tags: JSON.stringify(['Design System', 'Tokens']),
      position: 0
    },
    {
      id: 'task-5',
      project_id: projectId,
      column_id: 'col-inprogress',
      title: 'Real-time WebSocket Transaction Stream Sync',
      description: 'Implement Socket.IO backend gateway and state subscriptions for live ledger updates and notifications.',
      priority: 'Urgent',
      phase: 'Prototyping & Testing',
      assignee_id: 'u-david',
      creator_id: 'u-sarah',
      due_date: '2026-11-08',
      start_date: '2026-11-01',
      progress: 40,
      tags: JSON.stringify(['Backend', 'WebSockets']),
      position: 1
    },
    {
      id: 'task-6',
      project_id: projectId,
      column_id: 'col-todo',
      title: 'Interactive Micro-interactions & Haptic Prototyping',
      description: 'Prototype custom card swiping gesture animations and pull-to-refresh interactions using Framer / CSS transitions.',
      priority: 'Medium',
      phase: 'Prototyping & Testing',
      assignee_id: 'u-david',
      creator_id: 'u-alex',
      due_date: '2026-11-14',
      start_date: '2026-11-05',
      progress: 0,
      tags: JSON.stringify(['Mobile', 'Animation']),
      position: 0
    },
    {
      id: 'task-7',
      project_id: projectId,
      column_id: 'col-todo',
      title: 'End-to-End Accessibility & Screen Reader Audit',
      description: 'Audit high contrast ratios, screen reader labels, keyboard tab order, and focus indicators across all screens.',
      priority: 'Low',
      phase: 'Prototyping & Testing',
      assignee_id: 'u-emma',
      creator_id: 'u-sarah',
      due_date: '2026-11-18',
      start_date: '2026-11-10',
      progress: 0,
      tags: JSON.stringify(['QA', 'A11y']),
      position: 1
    }
  ];

  const insertTask = db.prepare(`
    INSERT INTO tasks (
      id, project_id, column_id, title, description, priority, phase,
      assignee_id, creator_id, due_date, start_date, progress, tags, position
    ) VALUES (
      @id, @project_id, @column_id, @title, @description, @priority, @phase,
      @assignee_id, @creator_id, @due_date, @start_date, @progress, @tags, @position
    )
  `);

  for (const t of tasks) {
    insertTask.run(t);
  }

  // Seed Checklists
  const checklists = [
    { id: 'chk-1', task_id: 'task-3', title: 'Export Figma frame variants', is_completed: 1, position: 0 },
    { id: 'chk-2', task_id: 'task-3', title: 'Connect prototype hotspots', is_completed: 1, position: 1 },
    { id: 'chk-3', task_id: 'task-3', title: 'Review with product owner', is_completed: 0, position: 2 },
    { id: 'chk-4', task_id: 'task-4', title: 'Create Tailwind CSS variables', is_completed: 1, position: 0 },
    { id: 'chk-5', task_id: 'task-4', title: 'Verify dark obsidian palette #0F0F1A', is_completed: 1, position: 1 },
    { id: 'chk-6', task_id: 'task-4', title: 'Test Royal Electric Blue #4C4DDC buttons', is_completed: 0, position: 2 },
    { id: 'chk-7', task_id: 'task-5', title: 'Setup room broadcasting in Socket.IO', is_completed: 1, position: 0 },
    { id: 'chk-8', task_id: 'task-5', title: 'Write unit tests for state updates', is_completed: 0, position: 1 }
  ];

  const insertChecklist = db.prepare(`
    INSERT INTO task_checklists (id, task_id, title, is_completed, position)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const c of checklists) {
    insertChecklist.run(c.id, c.task_id, c.title, c.is_completed, c.position);
  }

  // Seed Comments
  const comments = [
    {
      id: 'c-1',
      task_id: 'task-4',
      user_id: 'u-sarah',
      content: 'The Royal Electric Blue `#4C4DDC` looks spectacular against `#0F0F1A` obsidian. Makes the CTA pop cleanly!',
      created_at: new Date(Date.now() - 3600000 * 4).toISOString()
    },
    {
      id: 'c-2',
      task_id: 'task-4',
      user_id: 'u-alex',
      content: 'Thanks Sarah! Just finalized the button hover states `#3F40E7`. Will test on mobile next.',
      created_at: new Date(Date.now() - 3600000 * 2).toISOString()
    },
    {
      id: 'c-3',
      task_id: 'task-5',
      user_id: 'u-david',
      content: 'Socket rooms are working nicely now. Board moves will broadcast in under 20ms.',
      created_at: new Date(Date.now() - 3600000 * 1).toISOString()
    }
  ];

  const insertComment = db.prepare(`
    INSERT INTO comments (id, task_id, user_id, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const c of comments) {
    insertComment.run(c.id, c.task_id, c.user_id, c.content, c.created_at);
  }

  // Seed Notifications
  const notifications = [
    {
      id: 'n-1',
      user_id: 'u-alex',
      actor_id: 'u-sarah',
      type: 'task_assigned',
      message: 'Sarah Connor assigned you to "Dark & Light Theme Color Tokens & UI Kit"',
      entity_type: 'task',
      entity_id: 'task-4',
      is_read: 0,
      created_at: new Date(Date.now() - 3600000 * 3).toISOString()
    },
    {
      id: 'n-2',
      user_id: 'u-alex',
      actor_id: 'u-david',
      type: 'comment_added',
      message: 'David Miller commented on "Real-time WebSocket Transaction Stream Sync"',
      entity_type: 'task',
      entity_id: 'task-5',
      is_read: 0,
      created_at: new Date(Date.now() - 3600000 * 1).toISOString()
    },
    {
      id: 'n-3',
      user_id: 'u-alex',
      actor_id: 'u-emma',
      type: 'status_changed',
      message: 'Emma Watson moved "User Persona Interviews" to Completed',
      entity_type: 'task',
      entity_id: 'task-2',
      is_read: 1,
      created_at: new Date(Date.now() - 3600000 * 12).toISOString()
    }
  ];

  const insertNotification = db.prepare(`
    INSERT INTO notifications (id, user_id, actor_id, type, message, entity_type, entity_id, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const n of notifications) {
    insertNotification.run(n.id, n.user_id, n.actor_id, n.type, n.message, n.entity_type, n.entity_id, n.is_read, n.created_at);
  }

  console.log('Taskmanly database initialized and pre-seeded with sample workspace data!');
}

function seedExtraData() {
  const projectId = 'proj-fintech';

  // Mark 2 tasks as starred (to match the "2" badge in the UI)
  try {
    db.prepare("UPDATE tasks SET is_starred = 1 WHERE id IN ('task-4', 'task-5')").run();
  } catch (e) {}

  // Check request forms
  const reqCount = db.prepare('SELECT COUNT(*) as count FROM request_forms').get();
  if (reqCount.count === 0) {
    const requests = [
      {
        id: 'req-1',
        user_id: 'u-sarah',
        project_id: projectId,
        title: 'Add Apple Pay & Google Pay One-Tap Checkout Flow',
        category: 'Feature Request',
        priority: 'High',
        description: 'Users in user interviews expressed high interest in biometric 1-tap checkout. We should explore adding direct integration into checkout flow.',
        status: 'Under Review',
        created_at: new Date(Date.now() - 3600000 * 24).toISOString()
      },
      {
        id: 'req-2',
        user_id: 'u-emma',
        project_id: projectId,
        title: 'Typography contrast issue on OLED Dark Mode',
        category: 'Bug Report',
        priority: 'Urgent',
        description: 'Muted grey text on dark obsidian sidebar fails 4.5:1 ratio on certain OLED monitors when brightness is below 40%.',
        status: 'Approved',
        created_at: new Date(Date.now() - 3600000 * 18).toISOString()
      },
      {
        id: 'req-3',
        user_id: 'u-david',
        project_id: projectId,
        title: 'Lottie micro-interaction animation JSON assets',
        category: 'Asset Request',
        priority: 'Medium',
        description: 'Need exported 60fps JSON animations for pull-to-refresh spinner and transaction success checkmark.',
        status: 'Submitted',
        created_at: new Date(Date.now() - 3600000 * 8).toISOString()
      }
    ];

    const insertReq = db.prepare(`
      INSERT INTO request_forms (id, user_id, project_id, title, category, priority, description, status, created_at)
      VALUES (@id, @user_id, @project_id, @title, @category, @priority, @description, @status, @created_at)
    `);

    for (const r of requests) {
      insertReq.run(r);
    }
  }

  // Check timesheets
  const tsCount = db.prepare('SELECT COUNT(*) as count FROM timesheets').get();
  if (tsCount.count === 0) {
    const timesheets = [
      {
        id: 'ts-1',
        user_id: 'u-alex',
        task_id: 'task-4',
        project_id: projectId,
        hours: 4.5,
        description: 'Crafted Royal Electric Blue #4C4DDC button components and hover tokens',
        date: '2026-10-31',
        is_billable: 1,
        created_at: new Date(Date.now() - 3600000 * 20).toISOString()
      },
      {
        id: 'ts-2',
        user_id: 'u-david',
        task_id: 'task-5',
        project_id: projectId,
        hours: 6.0,
        description: 'Setup Socket.IO room subscriptions & cross-client synchronization',
        date: '2026-11-01',
        is_billable: 1,
        created_at: new Date(Date.now() - 3600000 * 6).toISOString()
      },
      {
        id: 'ts-3',
        user_id: 'u-emma',
        task_id: 'task-2',
        project_id: projectId,
        hours: 5.0,
        description: 'Synthesized 15 interview recordings and pain-point taxonomy',
        date: '2026-10-24',
        is_billable: 1,
        created_at: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 'ts-4',
        user_id: 'u-sarah',
        task_id: 'task-1',
        project_id: projectId,
        hours: 3.5,
        description: 'Executive roadmap sign-off and milestone scheduling',
        date: '2026-10-18',
        is_billable: 0,
        created_at: new Date(Date.now() - 3600000 * 72).toISOString()
      }
    ];

    const insertTs = db.prepare(`
      INSERT INTO timesheets (id, user_id, task_id, project_id, hours, description, date, is_billable, created_at)
      VALUES (@id, @user_id, @task_id, @project_id, @hours, @description, @date, @is_billable, @created_at)
    `);

    for (const ts of timesheets) {
      insertTs.run(ts);
    }
  }

  // Check activity logs
  const actCount = db.prepare('SELECT COUNT(*) as count FROM activity_logs').get();
  if (actCount.count === 0) {
    const activities = [
      {
        id: 'act-1',
        project_id: projectId,
        user_id: 'u-david',
        action: 'moved_task',
        entity_type: 'task',
        entity_id: 'task-5',
        details: 'Moved "Real-time WebSocket Transaction Stream Sync" to In Progress',
        created_at: new Date(Date.now() - 3600000 * 1).toISOString()
      },
      {
        id: 'act-2',
        project_id: projectId,
        user_id: 'u-alex',
        action: 'created_task',
        entity_type: 'task',
        entity_id: 'task-4',
        details: 'Created task "Dark & Light Theme Color Tokens & UI Kit"',
        created_at: new Date(Date.now() - 3600000 * 5).toISOString()
      },
      {
        id: 'act-3',
        project_id: projectId,
        user_id: 'u-emma',
        action: 'completed_task',
        entity_type: 'task',
        entity_id: 'task-2',
        details: 'Completed "User Persona Interviews (15 Participants)"',
        created_at: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: 'act-4',
        project_id: projectId,
        user_id: 'u-sarah',
        action: 'submitted_request',
        entity_type: 'request',
        entity_id: 'req-1',
        details: 'Submitted Request "Add Apple Pay & Google Pay One-Tap Checkout Flow"',
        created_at: new Date(Date.now() - 3600000 * 24).toISOString()
      }
    ];

    const insertAct = db.prepare(`
      INSERT INTO activity_logs (id, project_id, user_id, action, entity_type, entity_id, details, created_at)
      VALUES (@id, @project_id, @user_id, @action, @entity_type, @entity_id, @details, @created_at)
    `);

    for (const a of activities) {
      insertAct.run(a);
    }
  }
}


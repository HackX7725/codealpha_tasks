# Taskmanly — Collaborative Project Management Platform

A modern, production-grade real-time collaborative project management platform inspired by Trello and Asana, crafted using the **Taskmanly UI** design system.

![Taskmanly](https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80)

---

## 🎨 Design System & Theme Tokens

- **Brand Primary**: `#4C4DDC` (Royal Electric Blue)
- **Primary Hover / Active**: `#3F40E7`
- **Sidebar Background**: `#0F0F1A` (Dark Obsidian)
- **Main Workspace Background**: `#F8F9FA`
- **Card Surfaces**: Crisp white `#FFFFFF` with `#E5E7EB` borders
- **Typography**: `'SF Pro Display', 'Inter', system-ui, sans-serif`
- **Status Badges**:
  - **Completed**: `#10B981` (Green)
  - **In Progress**: `#4C4DDC` (Royal Blue)
  - **Review**: `#EAB308` (Yellow / Amber)
  - **Pending / To Do**: `#6B7280` (Slate)

---

## 🚀 Key Features

1. **Interactive View Modes**:
   - **Kanban Board**: Dynamic 60fps drag-and-drop columns (*To Do*, *In Progress*, *Review*, *Completed*) powered by `@hello-pangea/dnd`.
   - **List View**: Structured table grouped by project phases with collapsible sections.
   - **Gantt & Timeline**: Visual timeline bars spanning across weeks with progress indicators.
   - **Workload & Team**: Real-time capacity breakdown per member with completion rates.

2. **Rich Task Detail Modal**:
   - Markdown description editing.
   - Checklist & Subtasks builder with instant progress percentage calculation.
   - Live discussion and comment stream with user avatars and timestamps.
   - Assignee selection, priority tags (*Urgent*, *High*, *Medium*, *Low*), phase categorizer, and due date picker.

3. **Real-Time Collaboration (WebSockets & Socket.IO)**:
   - **Room Synchronization**: Moving a task card or updating columns broadcasts instantly across all connected sessions.
   - **Live Presence Stack**: Displays avatar bubbles of team members currently viewing the board.
   - **In-App Notification Center**: Sliding drawer with unread counter badge and real-time toast alerts for assignments and comments.

4. **Pre-Seeded Demo Accounts**:
   - **Alex Morgan** (`alex@taskmanly.com`) — Lead Product Designer (Admin)
   - **Sarah Connor** (`sarah@taskmanly.com`) — Principal Product Manager
   - **David Miller** (`david@taskmanly.com`) — Senior Frontend Engineer
   - **Emma Watson** (`emma@taskmanly.com`) — UX Researcher & QA
   - *Password for all demo accounts*: `password123`
   - *Quick Switcher*: Hover over the user avatar at the bottom-left of the sidebar to switch between any persona in 1 click!

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, `@hello-pangea/dnd`, `lucide-react`, `socket.io-client`
- **Backend**: Node.js, Express, `better-sqlite3`, SQLite, `socket.io`, `jsonwebtoken`, `bcryptjs`, `uuid`
- **Database**: Embedded SQLite with WAL mode and automatic foreign key constraints.

---

## 💻 Running Locally

### Option 1: Quick Launcher (Windows)
Double-click `start.bat` in the root folder.

### Option 2: Terminal Commands
1. **Start Backend**:
   ```bash
   cd server
   npm run dev
   ```
   *Runs on `http://localhost:5000`*

2. **Start Frontend**:
   ```bash
   cd client
   npm run dev
   ```
   *Runs on `http://localhost:3000`*

Visit `http://localhost:3000` in your browser. Open multiple windows or tabs to test real-time drag-and-drop synchronization and live comments!


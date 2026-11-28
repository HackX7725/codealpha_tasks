export function setupSocketIO(io) {
  // Map of projectId -> Set of { socketId, userId, name, avatar }
  const projectActiveViewers = new Map();

  io.on('connection', (socket) => {
    let currentProjectId = null;
    let currentUser = null;

    // Register user for direct notification channel
    socket.on('register_user', (userData) => {
      if (userData && userData.id) {
        currentUser = userData;
        socket.join(`user:${userData.id}`);
      }
    });

    // Join a project workspace room
    socket.on('join_project', ({ projectId, user }) => {
      if (!projectId) return;

      // Leave previous project room if any
      if (currentProjectId && currentProjectId !== projectId) {
        socket.leave(`project:${currentProjectId}`);
        removeViewer(currentProjectId, socket.id);
        broadcastViewers(currentProjectId);
      }

      currentProjectId = projectId;
      socket.join(`project:${projectId}`);

      if (user) {
        currentUser = user;
        addViewer(projectId, {
          socketId: socket.id,
          id: user.id,
          name: user.name,
          avatar_url: user.avatar_url
        });
        broadcastViewers(projectId);
      }
    });

    socket.on('leave_project', ({ projectId }) => {
      if (projectId) {
        socket.leave(`project:${projectId}`);
        removeViewer(projectId, socket.id);
        broadcastViewers(projectId);
        currentProjectId = null;
      }
    });

    socket.on('disconnect', () => {
      if (currentProjectId) {
        removeViewer(currentProjectId, socket.id);
        broadcastViewers(currentProjectId);
      }
    });

    function addViewer(projectId, viewer) {
      if (!projectActiveViewers.has(projectId)) {
        projectActiveViewers.set(projectId, new Map());
      }
      projectActiveViewers.get(projectId).set(viewer.socketId, viewer);
    }

    function removeViewer(projectId, socketId) {
      if (projectActiveViewers.has(projectId)) {
        projectActiveViewers.get(projectId).delete(socketId);
        if (projectActiveViewers.get(projectId).size === 0) {
          projectActiveViewers.delete(projectId);
        }
      }
    }

    function broadcastViewers(projectId) {
      if (!projectId) return;
      const viewersMap = projectActiveViewers.get(projectId);
      const uniqueViewers = [];
      const seenIds = new Set();

      if (viewersMap) {
        for (const v of viewersMap.values()) {
          if (!seenIds.has(v.id)) {
            seenIds.add(v.id);
            uniqueViewers.push(v);
          }
        }
      }

      io.to(`project:${projectId}`).emit('active_viewers_updated', {
        projectId,
        viewers: uniqueViewers
      });
    }
  });
}


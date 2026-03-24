import { createServer } from 'http';
import { Server } from 'socket.io';

const PORT = 3003;

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Store connected clients
const connectedClients = new Set<string>();

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  connectedClients.add(socket.id);

  // Send connection confirmation
  socket.emit('connected', { id: socket.id });

  // Handle data sync events
  socket.on('sync:request', async (data) => {
    console.log('Sync request received:', data.type);
    // Broadcast to all other clients to sync
    socket.broadcast.emit('sync:needed', { type: data.type });
  });

  // Handle data changes from clients
  socket.on('data:changed', (data) => {
    console.log('Data changed:', data.type);
    // Broadcast to all OTHER clients
    socket.broadcast.emit('data:update', data);
  });

  // Handle full sync request
  socket.on('full:sync', (data) => {
    console.log('Full sync requested');
    socket.broadcast.emit('full:sync:needed', { from: socket.id });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    connectedClients.delete(socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Sync WebSocket Server running on port ${PORT}`);
});

import { saveMessage } from '../routes/messages.js';
import { createCallRecord, endCallRecord } from '../routes/calls.js';

const onlineUsers = new Map();

export function setupSocket(io) {
  io.on('connection', (socket) => {
    const userId = socket.user.id;
    const username = socket.user.username;

    onlineUsers.set(userId, { socketId: socket.id, username });
    socket.join(`user:${userId}`);
    io.emit('presence:update', { userId, status: 'online' });

    socket.on('message:send', async ({ receiverId, content }) => {
      if (!receiverId || !content?.trim()) return;

      const message = await saveMessage(userId, receiverId, content.trim());
      const payload = { ...message, sender_name: username };

      io.to(`user:${receiverId}`).emit('message:receive', payload);
      socket.emit('message:sent', payload);
    });

    socket.on('call:initiate', async ({ calleeId, isVideo, callType = 'webrtc' }) => {
      const record = await createCallRecord({
        callerId: userId,
        calleeId,
        callType,
        isVideo,
      });

      io.to(`user:${calleeId}`).emit('call:incoming', {
        callId: record.id,
        callerId: userId,
        callerName: username,
        isVideo,
        callType,
      });

      socket.emit('call:initiated', { callId: record.id });
    });

    socket.on('call:offer', ({ callId, calleeId, offer }) => {
      io.to(`user:${calleeId}`).emit('call:offer', { callId, callerId: userId, offer });
    });

    socket.on('call:answer', ({ callId, callerId, answer }) => {
      io.to(`user:${callerId}`).emit('call:answer', { callId, calleeId: userId, answer });
    });

    socket.on('call:ice-candidate', ({ targetUserId, candidate }) => {
      io.to(`user:${targetUserId}`).emit('call:ice-candidate', {
        callId: null,
        fromUserId: userId,
        candidate,
      });
    });

    socket.on('call:accept', ({ callId, callerId }) => {
      io.to(`user:${callerId}`).emit('call:accepted', { callId, calleeId: userId });
    });

    socket.on('call:reject', async ({ callId, callerId }) => {
      io.to(`user:${callerId}`).emit('call:rejected', { callId });
      await endCallRecord(callId).catch(() => {});
    });

    socket.on('call:end', async ({ callId, targetUserId }) => {
      if (targetUserId) {
        io.to(`user:${targetUserId}`).emit('call:ended', { callId });
      }
      await endCallRecord(callId).catch(() => {});
    });

    socket.on('typing:start', ({ receiverId }) => {
      io.to(`user:${receiverId}`).emit('typing:start', { userId });
    });

    socket.on('typing:stop', ({ receiverId }) => {
      io.to(`user:${receiverId}`).emit('typing:stop', { userId });
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('presence:update', { userId, status: 'offline' });
    });
  });

  return onlineUsers;
}

export function getOnlineUsers() {
  return onlineUsers;
}

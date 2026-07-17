const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');

function authFromToken(token) {
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    return { id: data.sub, email: data.email, roles: data.roles || [] };
  } catch {
    return null;
  }
}

module.exports = function attachSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  
  const userSockets = new Map();

  io.use((socket, next) => {
    const auth = socket.handshake.auth || {};
    const header = socket.handshake.headers?.authorization || '';
    const token = auth.token || (header.startsWith('Bearer ') ? header.slice(7) : undefined);
    const user = token ? authFromToken(token) : null;
    if (!user) return next(new Error('unauthorized'));
    socket.user = user;
    next();
  });

  io.on('connection', (socket) => {
    const uid = String(socket.user.id);
    const set = userSockets.get(uid) || new Set();
    set.add(socket.id);
    userSockets.set(uid, set);

    
    socket.broadcast.emit('presence:user', { userId: uid, online: true });

    
    socket.on('conv:join', (convId) => {
      socket.join(`conv:${convId}`);
      socket.emit('conv:joined', convId);
    });

    
    socket.on('msg:send', async (payload, ack) => {
      try {
        const { conversation, text = '', attachments = [], to = [] } = payload || {};
        if (!conversation || (!text && !attachments.length)) throw new Error('invalid payload');

        const conv = await Conversation.findById(conversation);
        if (!conv || !conv.participants.map(String).includes(uid)) throw new Error('forbidden');

        const msg = await Message.create({
          conversation,
          from: uid,
          to,
          text,
          attachments,
          status: 'sent',
        });

        await Conversation.findByIdAndUpdate(conversation, { lastMessageAt: new Date() });

        const data = msg.toObject();
        io.to(`conv:${conversation}`).emit('msg:new', data);

       
        to.forEach((tid) => {
          const sockets = userSockets.get(String(tid));
          if (sockets?.size) io.to([...sockets]).emit('msg:delivered', { messageId: msg._id });
        });

        ack?.({ ok: true, id: msg._id });
      } catch (e) {
        ack?.({ ok: false, error: e.message });
      }
    });

    
    socket.on('typing', (convId, isTyping) => {
      socket.to(`conv:${convId}`).emit('typing', { userId: uid, isTyping: !!isTyping });
    });

    
    socket.on('msg:read', async ({ conversation, messageIds }) => {
      if (!conversation || !Array.isArray(messageIds)) return;
      await Message.updateMany(
        { _id: { $in: messageIds } },
        { $addToSet: { readBy: uid }, $set: { status: 'read' } }
      );
      io.to(`conv:${conversation}`).emit('msg:read', { userId: uid, messageIds });
    });

    socket.on('disconnect', () => {
      const s = userSockets.get(uid);
      if (s) {
        s.delete(socket.id);
        if (!s.size) {
          userSockets.delete(uid);
          socket.broadcast.emit('presence:user', { userId: uid, online: false });
        } else userSockets.set(uid, s);
      }
    });
  });

  return io;
};

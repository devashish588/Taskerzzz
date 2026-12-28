const prisma = require('../utils/prisma');

const CONTACT_SELECT = { id: true, name: true, email: true, avatar: true, role: true };

// Who a user can start a conversation with:
//   Super Admin - everyone; Admin - Super Admins and their own taskers; Tasker - their admin.
function contactsWhere(user) {
  const active = { isActive: true, deletedAt: null, id: { not: user.id } };
  if (user.role === 'SUPER_ADMIN') return active;
  if (user.role === 'ADMIN') return { ...active, OR: [{ role: 'SUPER_ADMIN' }, { managerId: user.id }] };
  return { ...active, id: user.managerId || '__none__' };
}

// You can message your contacts, and reply to anyone who has messaged you.
async function canMessage(user, toId) {
  const contact = await prisma.user.findFirst({ where: { AND: [contactsWhere(user), { id: toId }] }, select: { id: true } });
  if (contact) return true;
  const recipient = await prisma.user.findFirst({ where: { id: toId, isActive: true, deletedAt: null }, select: { id: true } });
  if (!recipient) return false;
  const theyWrote = await prisma.message.findFirst({ where: { fromId: toId, toId: user.id }, select: { id: true } });
  return Boolean(theyWrote);
}

// ── People you can start a conversation with ──────────────────────
exports.getContacts = async (req, res, next) => {
  try {
    const contacts = await prisma.user.findMany({ where: contactsWhere(req.user), select: CONTACT_SELECT, orderBy: { name: 'asc' } });
    res.status(200).json({ data: contacts });
  } catch (err) {
    next(err);
  }
};

// ── Get all messages for current user ──────────────────────────────
exports.getAllMessages = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const messages = await prisma.message.findMany({
      where: {
        OR: [{ fromId: userId }, { toId: userId }]
      },
      include: {
        from: { select: { id: true, name: true, email: true, avatar: true } },
        to: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json({ data: messages });
  } catch (err) {
    next(err);
  }
};

// ── Get conversation with a specific user ──────────────────────────
exports.getConversation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { otherUserId } = req.params;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { fromId: userId, toId: otherUserId },
          { fromId: otherUserId, toId: userId }
        ]
      },
      include: {
        from: { select: { id: true, name: true, email: true, avatar: true } },
        to: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    // Mark all received messages as read
    await prisma.message.updateMany({
      where: {
        fromId: otherUserId,
        toId: userId,
        isRead: false
      },
      data: { isRead: true }
    });

    res.status(200).json({ data: messages });
  } catch (err) {
    next(err);
  }
};

// ── Get list of recent conversations ───────────────────────────────
exports.getConversationsList = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get all unique users in conversations
    const messages = await prisma.message.findMany({
      where: {
        OR: [{ fromId: userId }, { toId: userId }]
      },
      orderBy: { createdAt: 'desc' }
    });

    // Group by conversation partner
    const conversations = new Map();
    for (const msg of messages) {
      const partnerId = msg.fromId === userId ? msg.toId : msg.fromId;
      if (!conversations.has(partnerId)) {
        conversations.set(partnerId, msg);
      }
    }

    // Get user details for each conversation partner
    const conversationsList = await Promise.all(
      Array.from(conversations.entries()).map(async ([partnerId, lastMsg]) => {
        const partner = await prisma.user.findUnique({
          where: { id: partnerId },
          select: { id: true, name: true, email: true, avatar: true, role: true }
        });

        // Count unread messages from this partner
        const unreadCount = await prisma.message.count({
          where: {
            fromId: partnerId,
            toId: userId,
            isRead: false
          }
        });

        return {
          partner,
          lastMessage: lastMsg.content,
          lastMessageTime: lastMsg.createdAt,
          unreadCount
        };
      })
    );

    res.status(200).json({ data: conversationsList });
  } catch (err) {
    next(err);
  }
};

// ── Send a message ────────────────────────────────────────────────
exports.sendMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { toId, content } = req.body;

    if (!toId || !content?.trim()) {
      return res.status(400).json({ message: 'Recipient and message content required' });
    }

    if (toId === userId) {
      return res.status(400).json({ message: 'You cannot message yourself' });
    }

    if (!(await canMessage(req.user, toId))) {
      return res.status(403).json({ message: 'You can only message people in your team' });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        fromId: userId,
        toId,
        content: content.trim()
      },
      include: {
        from: { select: { id: true, name: true, email: true, avatar: true } },
        to: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    // Create notification for recipient
    await prisma.notification.create({
      data: {
        userId: toId,
        fromId: userId,
        message: `New message from ${req.user.name}`,
        type: 'MESSAGE'
      }
    });

    res.status(201).json({ data: message });
  } catch (err) {
    next(err);
  }
};

// ── Get unread message count ──────────────────────────────────────
exports.getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const unreadCount = await prisma.message.count({
      where: {
        toId: userId,
        isRead: false
      }
    });

    res.status(200).json({ data: { unreadCount } });
  } catch (err) {
    next(err);
  }
};

// ── Mark message as read ──────────────────────────────────────────
exports.markAsRead = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const owned = await prisma.message.findFirst({ where: { id: messageId, toId: req.user.id }, select: { id: true } });
    if (!owned) return res.status(404).json({ message: 'Message not found' });

    const message = await prisma.message.update({
      where: { id: messageId },
      data: { isRead: true },
      include: {
        from: { select: { id: true, name: true } },
        to: { select: { id: true, name: true } }
      }
    });

    res.status(200).json({ data: message });
  } catch (err) {
    next(err);
  }
};

// ── Get unread notifications ──────────────────────────────────────
exports.getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      include: {
        from: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    res.status(200).json({ data: notifications });
  } catch (err) {
    next(err);
  }
};

// ── Mark notification as read ─────────────────────────────────────
exports.markNotificationRead = async (req, res, next) => {
  try {
    const { notificationId } = req.params;

    const { count } = await prisma.notification.updateMany({
      where: { id: notificationId, userId: req.user.id },
      data: { isRead: true }
    });
    if (count === 0) return res.status(404).json({ message: 'Notification not found' });

    res.status(200).json({ message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
};

// ── Delete a message ──────────────────────────────────────────────
exports.deleteMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { messageId } = req.params;

    const message = await prisma.message.findUnique({ where: { id: messageId } });
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.fromId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await prisma.message.delete({ where: { id: messageId } });
    res.status(200).json({ message: 'Message deleted' });
  } catch (err) {
    next(err);
  }
};

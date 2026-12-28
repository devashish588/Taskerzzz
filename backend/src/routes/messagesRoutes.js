const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  getAllMessages,
  getContacts,
  getConversation,
  getConversationsList,
  sendMessage,
  getUnreadCount,
  markAsRead,
  getNotifications,
  markNotificationRead,
  deleteMessage
} = require('../controllers/messagesController');

const router = express.Router();

// Each route authenticates itself: this router is mounted at /api, so a
// router-wide guard would demand a login for every other /api path too.

// Messages
router.get('/messages', authenticate, getAllMessages);
router.get('/messages/contacts', authenticate, getContacts);
router.get('/messages/conversation/:otherUserId', authenticate, getConversation);
router.get('/messages/list', authenticate, getConversationsList);
router.post('/messages/send', authenticate, sendMessage);
router.get('/messages/unread/count', authenticate, getUnreadCount);
router.patch('/messages/:messageId/read', authenticate, markAsRead);
router.delete('/messages/:messageId', authenticate, deleteMessage);

// Notifications
router.get('/notifications', authenticate, getNotifications);
router.patch('/notifications/:notificationId/read', authenticate, markNotificationRead);

module.exports = router;

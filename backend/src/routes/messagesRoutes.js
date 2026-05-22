const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  getAllMessages,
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

// All routes require authentication
router.use(authenticate);

// Messages
router.get('/messages', getAllMessages);
router.get('/messages/conversation/:otherUserId', getConversation);
router.get('/messages/list', getConversationsList);
router.post('/messages/send', sendMessage);
router.get('/messages/unread/count', getUnreadCount);
router.patch('/messages/:messageId/read', markAsRead);
router.delete('/messages/:messageId', deleteMessage);

// Notifications
router.get('/notifications', getNotifications);
router.patch('/notifications/:notificationId/read', markNotificationRead);

module.exports = router;

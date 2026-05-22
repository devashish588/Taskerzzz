# Quick Start: Messaging & Light Mode

## 1. Update Database Schema

The Prisma schema has been updated with new models for messaging. To apply these changes:

```bash
cd backend
npm run prisma:generate
npm run prisma:push
```

Or use:
```bash
npx prisma db push
npx prisma generate
```

This will:
- Create `messages` table
- Create `conversations` table  
- Add `fromId` relationship to `notifications`
- Update Prisma client

## 2. Restart Backend

After database migration, restart your backend server:

```bash
cd backend
npm start
```

The server will reload with the new messaging endpoints available.

## 3. Test the Features

### Testing Messaging:
1. Open the application in your browser
2. Log in with any user account
3. Click the **bell icon** in the top-right header
4. A messaging panel will open
5. Click **"+ Start conversation"** to select a user
6. Select any user and type a message
7. Press Enter or click Send to send the message
8. The unread count badge will appear on the bell icon for the recipient
9. Open the messaging panel again to view your conversations

### Testing Light Mode:
1. Click the **Sun/Moon icon** in the top-right header (next to notifications)
2. The entire interface will switch between dark and light modes
3. Your preference is automatically saved
4. Reload the page - your theme preference persists

## API Endpoints

### Messages
- `GET /api/messages` - Get all messages
- `GET /api/messages/list` - Get conversation list
- `GET /api/messages/conversation/:userId` - Get conversation with user
- `POST /api/messages/send` - Send message
  - Body: `{ toId: string, content: string }`
- `GET /api/messages/unread/count` - Get unread count
- `PATCH /api/messages/:messageId/read` - Mark as read
- `DELETE /api/messages/:messageId` - Delete message

### Notifications
- `GET /api/notifications` - Get notifications
- `PATCH /api/notifications/:notificationId/read` - Mark as read

## Component Structure

### Frontend Components:
- `components/Header.jsx` - Added messaging bell and theme toggle
- `components/MessagingPanel.jsx` - New messaging interface
- `store/themeStore.js` - Theme management (already existed)
- `api/modules.js` - Added `messagesApi` exports

### Backend Controllers:
- `controllers/messagesController.js` - Messaging logic
- `routes/messagesRoutes.js` - Message endpoints

### Database Models:
- `Message` - Stores messages between users
- `Notification` - Extended with `fromId` for message notifications
- `Conversation` - Groups conversations

## User Roles & Messaging

All users (Super Admin, Admin, Tasker) can message each other:

- **Super Admin** can message any Admin
- **Admins** can message Super Admin and any Tasker they manage
- **Taskers** can message their manager (Admin) and Super Admin
- All users can start conversations with each other

## Theme Colors (Light Mode)

Background: `#f8f9fa` (Light gray)
Sidebar: `#e7eaed` (Slightly darker gray)
Text: `#4e5661` (Dark gray)
Accent: `#1a7d7a` (Teal)

All other colors (orange, success, danger, warning) remain consistent.

## Troubleshooting

### Messages not sending?
- Check that backend is running and database migration completed
- Verify user IDs are valid
- Check browser console for errors

### Theme not changing?
- Verify localStorage is enabled
- Clear cache and reload
- Check browser console for theme store initialization

### Unread count not updating?
- The count refreshes every 5 seconds automatically
- Manually refresh the page
- Close and reopen the messaging panel

## Notes

- Messages are permanently deleted from database when deleted
- Theme preference persists across sessions via localStorage
- Unread messages auto-mark as read when conversation is opened
- All timestamps use local browser timezone

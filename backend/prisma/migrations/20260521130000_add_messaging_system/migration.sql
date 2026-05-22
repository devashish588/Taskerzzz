-- AlterTable for User model to add message relations
-- CreateTable Message
CREATE TABLE "messages" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "fromId" TEXT NOT NULL,
  "toId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "messages_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "users" ("id") ON DELETE CASCADE,
  CONSTRAINT "messages_toId_fkey" FOREIGN KEY ("toId") REFERENCES "users" ("id") ON DELETE CASCADE
);

-- AlterTable Notification to add fromId and keep backward compatibility
ALTER TABLE "notifications" ADD COLUMN "fromId" TEXT;
ALTER TABLE "notifications" ADD FOREIGN KEY ("fromId") REFERENCES "users" ("id") ON DELETE SET NULL;

-- CreateTable Conversation
CREATE TABLE "conversations" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "participantIds" TEXT NOT NULL,
  "lastMessage" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "messages_fromId_idx" ON "messages"("fromId");
CREATE INDEX "messages_toId_idx" ON "messages"("toId");
CREATE INDEX "notifications_fromId_idx" ON "notifications"("fromId");

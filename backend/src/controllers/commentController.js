const prisma = require('../utils/prisma');
const { findAccessibleTask, isSuperAdmin, isAdmin } = require('../utils/access');

const getComments = async (req, res, next) => {
  try {
    if (!(await findAccessibleTask(req.user, req.params.id))) return res.status(404).json({ error: 'Task not found' });
    const comments = await prisma.comment.findMany({
      where: { taskId: req.params.id },
      include: { user: { select: { id: true, name: true, avatar: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ comments });
  } catch (error) { next(error); }
};

const createComment = async (req, res, next) => {
  try {
    if (!req.body.content?.trim()) return res.status(400).json({ error: 'Comment cannot be empty' });
    if (!(await findAccessibleTask(req.user, req.params.id))) return res.status(404).json({ error: 'Task not found' });

    const comment = await prisma.comment.create({
      data: { taskId: req.params.id, userId: req.user.id, content: req.body.content.trim() },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });
    res.status(201).json({ comment });
  } catch (error) { next(error); }
};

// Authors can delete their own comments; admins can moderate comments on tasks they manage.
const deleteComment = async (req, res, next) => {
  try {
    const comment = await prisma.comment.findUnique({ where: { id: req.params.id } });
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const isAuthor = comment.userId === req.user.id;
    const canModerate = (isSuperAdmin(req.user) || isAdmin(req.user)) && (await findAccessibleTask(req.user, comment.taskId));
    if (!isAuthor && !canModerate) return res.status(403).json({ error: 'Access denied' });

    await prisma.comment.delete({ where: { id: req.params.id } });
    res.json({ message: 'Comment deleted' });
  } catch (error) { next(error); }
};

module.exports = { getComments, createComment, deleteComment };

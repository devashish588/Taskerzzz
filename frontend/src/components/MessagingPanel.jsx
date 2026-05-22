import { useState, useEffect } from 'react';
import { Send, X, Loader } from 'lucide-react';
import { messagesApi, usersApi } from '../api/modules';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const MessagingPanel = ({ onClose }) => {
  const { user: currentUser } = useAuthStore();
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [showUserList, setShowUserList] = useState(false);

  // Load conversations
  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const res = await messagesApi.getConversationsList();
      setConversations(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Load all users for starting new conversations
  useEffect(() => {
    if (showUserList) {
      loadAllUsers();
    }
  }, [showUserList]);

  const loadAllUsers = async () => {
    try {
      const res = await usersApi.getAll({ limit: 100 });
      // Filter out current user
      setAllUsers(res.data.data.filter(u => u.id !== currentUser.id));
    } catch (err) {
      console.error(err);
    }
  };

  // Load messages for selected user
  useEffect(() => {
    if (selectedUser) {
      loadMessages();
    }
  }, [selectedUser]);

  const loadMessages = async () => {
    if (!selectedUser) return;
    setLoading(true);
    try {
      const res = await messagesApi.getConversation(selectedUser.id);
      setMessages(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load messages');
    }
    setLoading(false);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    try {
      const res = await messagesApi.sendMessage(selectedUser.id, newMessage);
      setMessages([...messages, res.data]);
      setNewMessage('');
      loadConversations();
    } catch (err) {
      console.error(err);
      toast.error('Failed to send message');
    }
  };

  const handleSelectUser = (userToSelect) => {
    setSelectedUser(userToSelect);
    setShowUserList(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end lg:items-center justify-end z-50 animate-fade-in">
      <div className="bg-base-900 w-full lg:w-96 h-[80vh] lg:h-[600px] rounded-t-2xl lg:rounded-2xl flex flex-col border border-base-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-base-700">
          <h2 className="text-base font-bold text-cream">Messages</h2>
          <button onClick={onClose} className="text-base-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Conversations List */}
          <div className={`w-full lg:w-1/3 border-r border-base-700 flex flex-col ${selectedUser ? 'hidden lg:flex' : ''}`}>
            <div className="p-3 border-b border-base-700">
              <button
                onClick={() => setShowUserList(!showUserList)}
                className="w-full px-3 py-2 rounded-lg bg-accent/10 text-accent-light text-sm font-semibold hover:bg-accent/20 transition-colors"
              >
                + Start conversation
              </button>
            </div>

            {/* User List Dropdown */}
            {showUserList && (
              <div className="absolute top-20 left-0 right-0 bg-base-800 border border-base-700 rounded-lg m-3 max-h-48 overflow-y-auto z-10">
                {allUsers.map(u => (
                  <button
                    key={u.id}
                    onClick={() => handleSelectUser(u)}
                    className="w-full text-left px-3 py-2 hover:bg-base-700 border-b border-base-700/50 last:border-b-0 text-sm"
                  >
                    <p className="text-white font-medium">{u.name}</p>
                    <p className="text-base-400 text-[10px]">{u.role}</p>
                  </button>
                ))}
              </div>
            )}

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto">
              {conversations.length === 0 ? (
                <p className="text-center text-base-400 text-sm pt-8">No conversations yet</p>
              ) : (
                conversations.map(conv => (
                  <button
                    key={conv.partner.id}
                    onClick={() => handleSelectUser(conv.partner)}
                    className={`w-full text-left p-3 border-b border-base-700/50 transition-colors ${
                      selectedUser?.id === conv.partner.id ? 'bg-base-700' : 'hover:bg-base-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium text-sm truncate">{conv.partner.name}</p>
                        <p className="text-base-400 text-[11px] truncate">{conv.lastMessage}</p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-orange text-white text-[10px] font-bold flex-shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Messages View */}
          {selectedUser ? (
            <div className="w-full lg:w-2/3 flex flex-col">
              {/* Conversation Header */}
              <div className="p-4 border-b border-base-700 flex items-center justify-between bg-base-800">
                <button
                  onClick={() => setSelectedUser(null)}
                  className="lg:hidden text-accent-light text-sm font-semibold"
                >
                  ← Back
                </button>
                <div className="flex-1">
                  <p className="text-white font-bold text-sm">{selectedUser.name}</p>
                  <p className="text-base-400 text-[10px]">{selectedUser.role}</p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-base-950/50">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader size={20} className="text-base-500 animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-base-400 text-sm py-8">No messages yet. Start the conversation!</p>
                ) : (
                  messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.fromId === currentUser.id ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                          msg.fromId === currentUser.id
                            ? 'bg-accent text-white'
                            : 'bg-base-800 text-base-100'
                        }`}
                      >
                        <p>{msg.content}</p>
                        <p className="text-[9px] mt-1 opacity-70">
                          {new Date(msg.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-base-700 flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-3 py-2 rounded-lg bg-base-800 border border-base-700 text-white text-sm placeholder-base-500 focus:outline-none focus:border-accent/50"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="px-4 py-2 rounded-lg bg-accent text-white font-semibold text-sm hover:bg-accent-light disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          ) : (
            <div className="hidden lg:flex flex-1 items-center justify-center text-center">
              <div>
                <p className="text-base-400">Select a conversation to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagingPanel;

'use client';

import { useState, useEffect } from 'react';
import { Navigation } from '@/components/navigation';
import { Send, Search, Circle, MessageSquare } from 'lucide-react';
import { useTheme } from 'next-themes';
import { supabase } from '@/lib/supabase';
import { Database } from '@/types/supabase';

type ConversationSummary = {
  id: string;
  buyer_profile_id: string;
  seller_profile_id: string;
  listing_id: string | null;
  dealer_id: string | null;
  created_at: string;
  updated_at: string;
  buyer_name: string | null;
  seller_name: string | null;
  listing_year: string | null;
  listing_make: string | null;
  listing_model: string | null;
  latest_message_body: string | null;
  latest_message_created_at: string | null;
  latest_message_sender_id: string | null;
};

type Message = Database['public']['Tables']['messages']['Row'];

export default function MessagesCinematicPage() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
    loadUserAndConversations();
  }, []);

  async function loadUserAndConversations() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    setCurrentUserId(user.id);

    const { data, error } = await supabase
      .from('conversation_summaries')
      .select('*')
      .or(`buyer_profile_id.eq.${user.id},seller_profile_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (data) {
      setConversations(data as ConversationSummary[]);
      if (data.length > 0 && !selectedConvId) {
        setSelectedConvId(data[0].id);
        loadMessages(data[0].id);
      }
    }
    setLoading(false);
  }

  async function loadMessages(conversationId: string) {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data);
      markMessagesAsRead(conversationId);
    }
  }

  async function markMessagesAsRead(conversationId: string) {
    if (!currentUserId) return;
    
    const hasUnread = messages.some(
      m => m.sender_profile_id !== currentUserId && !m.read_at
    );
    
    if (!hasUnread) return;
    
    await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_profile_id', currentUserId)
      .is('read_at', null);
  }

  async function sendMessage() {
    if (!messageInput.trim() || !selectedConvId || !currentUserId) return;

    const { error } = await supabase
      .from('messages')
      .insert({
        conversation_id: selectedConvId,
        sender_profile_id: currentUserId,
        body: messageInput.trim()
      });

    if (!error) {
      setMessageInput('');
      loadMessages(selectedConvId);
      loadUserAndConversations();
    }
  }

  useEffect(() => {
    if (selectedConvId) {
      loadMessages(selectedConvId);
    }
  }, [selectedConvId]);

  if (!mounted) {
    return null;
  }

  const selectedConversation = conversations.find(c => c.id === selectedConvId);

  const getOtherParticipant = (conv: ConversationSummary) => {
    if (currentUserId === conv.buyer_profile_id) {
      return conv.seller_name || 'Unknown';
    }
    return conv.buyer_name || 'Unknown';
  };

  const getVehicleInfo = (conv: ConversationSummary) => {
    if (conv.listing_year && conv.listing_make && conv.listing_model) {
      return `${conv.listing_year} ${conv.listing_make} ${conv.listing_model}`;
    }
    return "General Inquiry";
  };

  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const formatMessageTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <div className={`min-h-screen relative overflow-hidden ${theme === 'dark' ? 'bg-[#0A0A0F]' : 'bg-gradient-to-br from-stone-50 via-red-50/30 to-yellow-50/40'}`}>
      {/* Background */}
      {theme === 'dark' ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-red-950/40 via-[#0A0A0A] to-yellow-950/30" />
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-transparent rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-transparent rounded-full blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' /%3E%3C/filter%3E%3Crect width=\'100\' height=\'100\' filter=\'url(%23noise)\' /%3E%3C/svg%3E")',
          }} />
        </>
      ) : (
        <>
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-transparent rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-transparent rounded-full blur-[100px]" />
        </>
      )}
      
      <Navigation />
      
      <main className="relative pt-24 px-6 pb-8">
        <div className="max-w-[1600px] mx-auto h-[calc(100vh-10rem)]">
          
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className={theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}>Loading conversations...</div>
            </div>
          ) : conversations.length === 0 ? (
            <div className={`flex flex-col items-center justify-center h-full rounded-3xl backdrop-blur-2xl ${
              theme === 'dark' 
                ? 'bg-red-950/40 border border-red-500/10' 
                : 'bg-white/60 border border-red-200/50'
            }`}>
              <MessageSquare className={`w-16 h-16 mb-4 ${theme === 'dark' ? 'text-zinc-500' : 'text-slate-400'}`} />
              <h3 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                No conversations yet
              </h3>
              <p className={theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}>
                Start by messaging a seller from a vehicle listing
              </p>
            </div>
          ) : (
            <div className="flex gap-6 h-full">
              
              {/* Conversations Sidebar */}
              <div className={`w-96 flex flex-col backdrop-blur-2xl rounded-3xl shadow-xl transition-all duration-300 ${
                theme === 'dark'
                  ? 'bg-gradient-to-b from-red-950/60 to-zinc-900/60 border border-red-500/10 shadow-[0_0_80px_rgba(239,68,68,0.2)]'
                  : 'bg-white/70 border border-red-200/50 shadow-[0_8px_32px_rgba(239,68,68,0.08)] hover:shadow-[0_12px_48px_rgba(239,68,68,0.12)]'
              }`}>
                
                {/* Header */}
                <div className={`p-6 ${theme === 'dark' ? 'border-b border-white/5' : 'border-b border-red-100/50'}`}>
                  <h1 className={`text-2xl font-bold bg-gradient-to-r ${
                    theme === 'dark' 
                      ? 'from-red-400 via-yellow-400 to-red-500' 
                      : 'from-red-600 via-yellow-600 to-red-700'
                  } bg-clip-text text-transparent mb-4`}>
                    Messages
                  </h1>
                  <div className="relative">
                    <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${theme === 'dark' ? 'text-zinc-500' : 'text-slate-400'}`} />
                    <input
                      type="text"
                      placeholder="Search conversations..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm transition-all ${
                        theme === 'dark'
                          ? 'bg-red-950/30 text-white placeholder-zinc-500 border border-red-500/20 focus:border-red-500/50 focus:ring-2 focus:ring-red-500/20'
                          : 'bg-white/80 text-slate-900 placeholder-slate-400 border border-red-200/50 focus:border-red-400 focus:ring-2 focus:ring-red-200/50 shadow-inner'
                      } focus:outline-none`}
                    />
                  </div>
                </div>

                {/* Conversations List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {conversations.map((conv) => {
                    const hasUnread = conv.latest_message_sender_id && 
                                     conv.latest_message_sender_id !== currentUserId;
                    return (
                      <button
                        key={conv.id}
                        onClick={() => setSelectedConvId(conv.id)}
                        className={`w-full p-4 flex items-start gap-3 rounded-2xl transition-all duration-300 ${
                          selectedConvId === conv.id
                            ? theme === 'dark'
                              ? 'bg-gradient-to-r from-red-600/20 to-yellow-600/20 border border-red-500/40 shadow-[0_0_30px_rgba(239,68,68,0.15)]'
                              : 'bg-gradient-to-r from-red-100/60 to-yellow-100/60 border border-red-300/60 shadow-lg'
                            : theme === 'dark'
                              ? 'hover:bg-red-950/20 border border-transparent'
                              : 'hover:bg-red-50/50 border border-transparent hover:shadow-md'
                        }`}
                      >
                        <div className="relative">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-semibold ${
                            theme === 'dark' 
                              ? 'bg-red-600/20 text-red-400 ring-2 ring-white/10' 
                              : 'bg-red-100 text-red-700 ring-2 ring-red-200/50'
                          }`}>
                            {getOtherParticipant(conv).charAt(0).toUpperCase()}
                          </div>
                          {hasUnread && (
                            <Circle className="absolute -top-1 -right-1 w-3 h-3 fill-red-500 text-red-500" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`font-semibold text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                              {getOtherParticipant(conv)}
                            </span>
                            <span className={`text-xs ${theme === 'dark' ? 'text-zinc-500' : 'text-slate-500'}`}>
                              {formatTime(conv.latest_message_created_at)}
                            </span>
                          </div>
                          <p className={`text-xs mb-1 ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}`}>
                            {getVehicleInfo(conv)}
                          </p>
                          <p className={`text-sm truncate ${
                            hasUnread 
                              ? theme === 'dark' ? 'text-zinc-300' : 'text-slate-700'
                              : theme === 'dark' ? 'text-zinc-500' : 'text-slate-500'
                          }`}>
                            {conv.latest_message_body || 'No messages yet'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chat Area */}
              <div className={`flex-1 flex flex-col backdrop-blur-2xl rounded-3xl overflow-hidden transition-all duration-300 ${
                theme === 'dark'
                  ? 'bg-gradient-to-b from-blue-950/40 to-zinc-900/40 border border-red-500/10 shadow-[0_0_80px_rgba(59,130,246,0.15)]'
                  : 'bg-white/60 border border-red-200/50 shadow-[0_8px_32px_rgba(239,68,68,0.08)] hover:shadow-[0_12px_48px_rgba(239,68,68,0.12)]'
              }`}>
                
                {/* Chat Header */}
                {selectedConversation && (
                  <div className={`p-6 flex items-center gap-4 transition-all ${
                    theme === 'dark'
                      ? 'border-b border-red-500/10 bg-gradient-to-r from-red-950/40 to-yellow-950/30'
                      : 'border-b border-red-100/50 bg-gradient-to-r from-red-50/50 to-yellow-50/50'
                  }`}>
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold ${
                      theme === 'dark' 
                        ? 'bg-red-600/20 text-red-400 ring-2 ring-red-500/30' 
                        : 'bg-red-100 text-red-700 ring-2 ring-red-300/50'
                    }`}>
                      {getOtherParticipant(selectedConversation).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <h2 className={`font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {getOtherParticipant(selectedConversation)}
                      </h2>
                      <p className={`text-sm ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}`}>
                        {getVehicleInfo(selectedConversation)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                  {messages.map((message) => {
                    const isMe = message.sender_profile_id === currentUserId;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-4 duration-300`}
                      >
                        <div
                          className={`max-w-md px-5 py-4 rounded-2xl transition-all duration-200 ${
                            isMe
                              ? theme === 'dark'
                                ? 'bg-gradient-to-r from-red-600 to-yellow-600 text-white rounded-br-sm shadow-[0_8px_32px_rgba(239,68,68,0.4)]'
                                : 'bg-gradient-to-r from-red-500 to-indigo-500 text-white rounded-br-sm shadow-[0_4px_24px_rgba(239,68,68,0.3)] hover:shadow-[0_8px_32px_rgba(239,68,68,0.4)]'
                              : theme === 'dark'
                                ? 'bg-red-950/40 backdrop-blur-sm text-white rounded-bl-sm border border-red-500/20'
                                : 'bg-white/90 backdrop-blur-sm text-slate-900 rounded-bl-sm border border-red-200/50 shadow-lg hover:shadow-xl'
                          }`}
                        >
                          <p className="text-sm leading-relaxed">{message.body}</p>
                          <span
                            className={`text-xs mt-2 block ${
                              isMe 
                                ? theme === 'dark' ? 'text-red-100' : 'text-red-50'
                                : theme === 'dark' ? 'text-zinc-500' : 'text-slate-500'
                            }`}
                          >
                            {formatMessageTime(message.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Message Input */}
                <div className={`p-6 transition-all ${
                  theme === 'dark'
                    ? 'border-t border-red-500/10 bg-gradient-to-r from-red-950/50 to-zinc-900/60'
                    : 'border-t border-red-100/50 bg-gradient-to-r from-blue-50/50 to-white/50'
                }`}>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      placeholder="Type your message..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      className={`flex-1 px-5 py-4 rounded-2xl text-sm transition-all ${
                        theme === 'dark'
                          ? 'bg-red-950/30 text-white placeholder-zinc-500 border border-red-500/20 focus:border-red-500/50 focus:ring-2 focus:ring-red-500/20'
                          : 'bg-white/90 text-slate-900 placeholder-slate-400 border border-red-200/50 focus:border-red-400 focus:ring-2 focus:ring-red-200/50 shadow-inner'
                      } focus:outline-none`}
                    />
                    <button
                      onClick={sendMessage}
                      className={`px-8 py-4 rounded-2xl transition-all flex items-center gap-2 ${
                        theme === 'dark'
                          ? 'bg-gradient-to-r from-red-600 to-yellow-600 hover:from-red-500 hover:to-yellow-500 text-white shadow-[0_8px_32px_rgba(239,68,68,0.4)] hover:shadow-[0_8px_40px_rgba(239,68,68,0.5)]'
                          : 'bg-gradient-to-r from-red-500 to-indigo-500 hover:from-red-600 hover:to-yellow-600 text-white shadow-[0_4px_24px_rgba(239,68,68,0.3)] hover:shadow-[0_8px_32px_rgba(239,68,68,0.4)] hover:-translate-y-0.5'
                      }`}
                    >
                      <Send className="w-4 h-4" />
                      <span className="font-medium">Send</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/components/theme-provider';
import { themes } from '@/lib/themes';
import { Send, ArrowLeft, Search, CheckCircle } from 'lucide-react';
import Navigation from '@/components/navigation';
import { supabase } from '@/lib/supabase';
import { AutoTrimmedImage } from '@/components/auto-trimmed-image';
import { Footer } from '@/components/footer';

interface ConversationSummary {
  id: string;
  buyer_profile_id: string;
  seller_profile_id: string;
  buyer_name: string;
  seller_name: string;
  listing_year?: number;
  listing_make?: string;
  listing_model?: string;
  listing_trim?: string;
  listing_mileage?: number;
  listing_price?: number;
  listing_cover_image?: string;
  latest_message_body?: string;
  latest_message_created_at?: string;
  latest_message_sender_id?: string;
  updated_at: string;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_profile_id: string;
  body: string;
  created_at: string;
  read_at?: string;
}

export default function MessagesPage() {
  const [mounted, setMounted] = useState(false);
  const { theme } = useTheme();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'dealers' | 'private'>('all');
  
  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  useEffect(() => {
    setMounted(true);
    loadCurrentUser();
    loadConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUserId(user?.id || null);
  };

  const loadConversations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('conversation_summaries')
      .select('*')
      .order('updated_at', { ascending: false });

    if (data && !error) {
      const conversationsWithImages = await Promise.all(
        data.map(async (conv) => {
          if (conv.listing_cover_image) {
            const { data: urlData } = supabase.storage
              .from('vehicle-images')
              .getPublicUrl(conv.listing_cover_image);
            return { ...conv, listing_cover_image: urlData.publicUrl };
          }
          return conv;
        })
      );
      setConversations(conversationsWithImages);
    }
    setLoading(false);
  };

  const loadMessages = async (conversationId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (data && !error) {
      setMessages(data);
    }
  };

  const sendMessage = async () => {
    if (!messageInput.trim() || !selectedConversation || !currentUserId) return;

    const { error } = await supabase
      .from('messages')
      .insert({
        conversation_id: selectedConversation.id,
        sender_profile_id: currentUserId,
        body: messageInput,
      });

    if (!error) {
      setMessageInput('');
      loadMessages(selectedConversation.id);
      loadConversations();
    }
  };

  const getOtherParticipantName = (conv: ConversationSummary) => {
    if (!currentUserId) return '';
    return conv.buyer_profile_id === currentUserId ? conv.seller_name : conv.buyer_name;
  };

  const getVehicleInfo = (conv: ConversationSummary) => {
    const parts = [];
    if (conv.listing_year) parts.push(conv.listing_year);
    if (conv.listing_make) parts.push(conv.listing_make);
    if (conv.listing_model) parts.push(conv.listing_model);
    if (conv.listing_trim) parts.push(conv.listing_trim);
    if (conv.listing_mileage) parts.push(conv.listing_mileage.toLocaleString() + ' km');
    if (conv.listing_price) parts.push('$' + conv.listing_price.toLocaleString());
    return parts.length > 0 ? parts.join(' • ') : 'No vehicle';
  };

  const formatTime = (timestamp?: string) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) return diffMins + 'm ago';
    if (diffMins < 1440) return Math.floor(diffMins / 60) + 'h ago';
    return Math.floor(diffMins / 1440) + 'd ago';
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const hasUnreadMessages = (conv: ConversationSummary) => {
    return conv.latest_message_sender_id && conv.latest_message_sender_id !== currentUserId;
  };

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch = searchQuery === '' || 
      getOtherParticipantName(conv).toLowerCase().includes(searchQuery.toLowerCase()) ||
      getVehicleInfo(conv).toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesSearch;
  });

  const isDealerConversation = (conv: ConversationSummary) => {
    return conv.seller_name?.includes('Motors') || conv.seller_name?.includes('Auto');
  };

  const displayedConversations = filteredConversations.filter((conv) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'dealers') return isDealerConversation(conv);
    if (activeTab === 'private') return !isDealerConversation(conv);
    return true;
  });

  if (!mounted) {
    return null;
  }

  return (
    <>
      <Navigation />
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: currentTheme.bg.primary,
          paddingTop: '6rem',
        }}
      >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1
            style={{
              fontSize: '3.5rem',
              fontWeight: '700',
              color: currentTheme.text.primary,
              marginBottom: '0.75rem',
              letterSpacing: '-0.02em',
            }}
          >
            Messages
          </h1>
          <p
            style={{
              fontSize: '1.125rem',
              color: currentTheme.text.secondary,
            }}
          >
            Conversations with dealers, sellers, and users.
          </p>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <div style={{
            position: 'relative',
            marginBottom: '1.5rem',
          }}>
            <Search style={{
              position: 'absolute',
              left: '1.25rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '20px',
              height: '20px',
              color: currentTheme.icon.primary,
            }} />
            <input
              type="text"
              placeholder="Search conversations"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '1rem 1rem 1rem 3.5rem',
                borderRadius: '50px',
                border: 'none',
                backgroundColor: currentTheme.bg.secondary,
                color: currentTheme.text.primary,
                fontSize: '1rem',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {(['all', 'dealers', 'private'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '0.625rem 1.5rem',
                  borderRadius: '50px',
                  border: 'none',
                  backgroundColor: activeTab === tab ? currentTheme.badge.bg : currentTheme.bg.secondary,
                  color: activeTab === tab ? currentTheme.badge.text : currentTheme.text.primary,
                  fontSize: '0.9375rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  transition: 'all 0.2s',
                }}
              >
                {tab === 'all' ? 'All' : tab === 'dealers' ? 'Dealers' : 'Private'}
              </button>
            ))}
          </div>
        </div>
        
        {selectedConversation ? (
          <div style={{ 
            position: 'fixed',
            top: '6rem',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: currentTheme.bg.primary,
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{ 
              height: '72px',
              backgroundColor: currentTheme.bg.primary,
              borderBottom: '1px solid ' + currentTheme.border.default,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 1.5rem',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button
                  onClick={() => setSelectedConversation(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    color: currentTheme.text.secondary,
                  }}
                >
                  <ArrowLeft style={{ width: '24px', height: '24px' }} />
                </button>
                
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: currentTheme.bg.secondary,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: currentTheme.text.primary,
                }}>
                  {getOtherParticipantName(selectedConversation).charAt(0).toUpperCase()}
                </div>
                
                <div>
                  <h2 style={{ 
                    fontSize: '1.0625rem', 
                    fontWeight: '600', 
                    color: currentTheme.text.primary,
                    margin: 0,
                    marginBottom: '0.25rem'
                  }}>
                    {getOtherParticipantName(selectedConversation)}
                  </h2>
                  <p style={{ 
                    fontSize: '0.8125rem', 
                    color: currentTheme.text.muted,
                    margin: 0 
                  }}>
                    Usually replies within an hour
                  </p>
                </div>
              </div>
            </div>

            <div style={{ 
              flex: 1,
              overflowY: 'auto', 
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              backgroundColor: currentTheme.bg.primary,
            }}>
              {messages.map((message) => {
                const isMe = message.sender_profile_id === currentUserId;
                return (
                  <div
                    key={message.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isMe ? 'flex-end' : 'flex-start',
                      gap: '0.375rem'
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '65%',
                        padding: '0.875rem 1.125rem',
                        borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                        backgroundColor: isMe ? currentTheme.badge.bg : currentTheme.bg.secondary,
                        color: isMe ? currentTheme.badge.text : currentTheme.text.primary,
                      }}
                    >
                      <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: '1.5' }}>
                        {message.body}
                      </p>
                    </div>
                    <p style={{ 
                      fontSize: '0.6875rem',
                      color: currentTheme.text.muted,
                      margin: 0,
                      textTransform: 'uppercase',
                      letterSpacing: '0.025em',
                    }}>
                      {formatMessageTime(message.created_at)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div style={{ 
              padding: '1rem 1.5rem',
              borderTop: '1px solid ' + currentTheme.border.default,
              backgroundColor: currentTheme.bg.primary,
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              flexShrink: 0,
            }}>
              <input
                type="text"
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                style={{
                  flex: 1,
                  padding: '0.875rem 1.125rem',
                  borderRadius: '24px',
                  border: 'none',
                  backgroundColor: currentTheme.bg.secondary,
                  color: currentTheme.text.primary,
                  fontSize: '0.9375rem',
                  outline: 'none',
                }}
              />
              <button
                onClick={sendMessage}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: currentTheme.badge.bg,
                  color: currentTheme.badge.text,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Send style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column',
              gap: '1rem',
              maxWidth: '100%',
            }}>
              {displayedConversations.map((conv) => {
                const isDealer = isDealerConversation(conv);
                return (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    style={{
                      backgroundColor: currentTheme.bg.card,
                      border: '1px solid ' + currentTheme.border.default,
                      borderRadius: '12px',
                      padding: '1.5rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s',
                      display: 'flex',
                      gap: '1rem',
                      alignItems: 'flex-start',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = currentTheme.bg.hover;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = currentTheme.bg.card;
                    }}
                  >
                    {conv.listing_cover_image ? (
                      <AutoTrimmedImage
                        src={conv.listing_cover_image}
                        alt="Listing"
                        style={{
                          width: '120px',
                          height: '90px',
                          borderRadius: '8px',
                          objectFit: 'cover',
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '120px',
                        height: '90px',
                        borderRadius: '8px',
                        backgroundColor: currentTheme.bg.secondary,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        <span style={{ fontSize: '0.75rem', color: currentTheme.text.muted }}>No img</span>
                      </div>
                    )}

                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        backgroundColor: currentTheme.bg.secondary,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        fontWeight: '600',
                        color: '#FFF',
                        flexShrink: 0,
                      }}
                    >
                      {getOtherParticipantName(conv).charAt(0).toUpperCase()}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <h3
                            style={{
                              fontSize: '1.0625rem',
                              fontWeight: '600',
                              color: currentTheme.text.primary,
                              margin: 0,
                            }}
                          >
                            {getOtherParticipantName(conv)}
                          </h3>
                          {isDealer && (
                            <CheckCircle style={{ 
                              width: '18px', 
                              height: '18px', 
                              color: currentTheme.icon.secondary,
                            }} />
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              fontSize: '0.875rem',
                              color: currentTheme.icon.primary,
                              fontWeight: '500',
                            }}
                          >
                            {formatTime(conv.latest_message_created_at)}
                          </span>
                          {hasUnreadMessages(conv) && (
                            <div
                              style={{
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                backgroundColor: currentTheme.unread.dot,
                              }}
                            />
                          )}
                        </div>
                      </div>

                      <p
                        style={{
                          fontSize: '0.9375rem',
                          color: currentTheme.text.secondary,
                          marginBottom: '0.5rem',
                          lineHeight: '1.5',
                          margin: '0 0 0.5rem 0',
                        }}
                      >
                        {conv.latest_message_body || 'No messages yet'}
                      </p>

                      <p
                        style={{
                          fontSize: '0.875rem',
                          color: currentTheme.icon.primary,
                          margin: 0,
                          fontWeight: '500',
                        }}
                      >
                        {getVehicleInfo(conv)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {!loading && displayedConversations.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ fontSize: '1.125rem', color: currentTheme.text.secondary }}>
                  No conversations found
                </p>
              </div>
            )}
          </>
        )}
        </div>
      </div>
      <Footer />
    </>
  );
}

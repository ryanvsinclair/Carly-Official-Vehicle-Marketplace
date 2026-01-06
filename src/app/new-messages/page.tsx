'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/components/theme-provider';
import { themes } from '@/lib/themes';
import { Search, CheckCircle } from 'lucide-react';
import Navigation from '@/components/navigation';
import Footer from '@/components/footer';

interface Conversation {
  id: string;
  name: string;
  verified: boolean;
  message: string;
  vehicle: string;
  time: string;
  hasUnread: boolean;
  avatar: string;
}

const mockConversations: Conversation[] = [
  {
    id: '1',
    name: 'Premium Motors',
    verified: true,
    message: 'The 2024 Tesla Model S is still available. Would you like to schedule a test drive?',
    vehicle: 'Re: 2024 Tesla Model S',
    time: '2m ago',
    hasUnread: true,
    avatar: 'P',
  },
  {
    id: '2',
    name: 'Luxury Auto Group',
    verified: true,
    message: 'Thanks for your interest! I can offer you a special price on this one.',
    vehicle: 'Re: 2023 Porsche Taycan',
    time: '1h ago',
    hasUnread: false,
    avatar: 'L',
  },
  {
    id: '3',
    name: 'Elite Vehicles',
    verified: false,
    message: 'Sure, we can arrange a viewing this weekend. What time works best for you?',
    vehicle: 'Re: 2024 Lucid Air',
    time: '3h ago',
    hasUnread: false,
    avatar: 'E',
  },
];

export default function NewMessagesPage() {
  const [mounted, setMounted] = useState(false);
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  useEffect(() => {
    setMounted(true);
  }, []);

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
          paddingTop: '8rem',
        }}
      >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1
            style={{
              fontSize: '3rem',
              fontWeight: '700',
              color: currentTheme.text.primary,
              marginBottom: '0.5rem',
            }}
          >
            Messages
          </h1>
          <p
            style={{
              fontSize: '1rem',
              color: currentTheme.text.secondary,
            }}
          >
            Conversations with dealers, sellers, and users.
          </p>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: '2rem' }}>
          <div
            style={{
              position: 'relative',
              maxWidth: '600px',
              margin: '0 auto',
            }}
          >
            <Search
              style={{
                position: 'absolute',
                left: '1.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '20px',
                height: '20px',
                color: currentTheme.icon.primary,
              }}
            />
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
                backgroundColor: currentTheme.bg.search,
                color: currentTheme.text.primary,
                fontSize: '0.95rem',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            marginBottom: '2rem',
            justifyContent: 'flex-start',
          }}
        >
          {['All', 'Dealers', 'Private'].map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              style={{
                padding: '0.5rem 1.5rem',
                borderRadius: '50px',
                border: 'none',
                backgroundColor:
                  activeFilter === filter
                    ? currentTheme.badge.bg
                    : currentTheme.badge.inactive,
                color:
                  activeFilter === filter
                    ? currentTheme.badge.text
                    : currentTheme.badge.inactiveText,
                fontSize: '0.9rem',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Conversations List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {mockConversations.map((conv) => (
            <div
              key={conv.id}
              style={{
                backgroundColor: currentTheme.bg.card,
                border: `1px solid ${currentTheme.border.default}`,
                borderRadius: '16px',
                padding: '1.5rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = currentTheme.bg.hover;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = currentTheme.bg.card;
              }}
            >
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                {/* Avatar */}
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: currentTheme.bg.secondary,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem',
                    fontWeight: '600',
                    color: currentTheme.text.primary,
                    flexShrink: 0,
                  }}
                >
                  {conv.avatar}
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Name and Time */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <h3
                        style={{
                          fontSize: '1rem',
                          fontWeight: '600',
                          color: currentTheme.text.primary,
                          margin: 0,
                        }}
                      >
                        {conv.name}
                      </h3>
                      {conv.verified && (
                        <CheckCircle
                          style={{
                            width: '16px',
                            height: '16px',
                            color: currentTheme.icon.primary,
                          }}
                        />
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        style={{
                          fontSize: '0.85rem',
                          color: currentTheme.text.muted,
                        }}
                      >
                        {conv.time}
                      </span>
                      {conv.hasUnread && (
                        <div
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: currentTheme.unread.dot,
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Message */}
                  <p
                    style={{
                      fontSize: '0.9rem',
                      color: currentTheme.text.primary,
                      marginBottom: '0.5rem',
                      lineHeight: '1.4',
                      margin: '0.25rem 0',
                    }}
                  >
                    {conv.message}
                  </p>

                  {/* Vehicle */}
                  <p
                    style={{
                      fontSize: '0.85rem',
                      color: currentTheme.text.brand,
                      margin: 0,
                    }}
                  >
                    {conv.vehicle}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    <Footer />
    </>
  );
}

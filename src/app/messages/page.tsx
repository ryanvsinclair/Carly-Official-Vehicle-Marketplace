"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { Search, Send } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  sender: "user" | "other";
  text: string;
  time: string;
}

interface Conversation {
  id: string;
  name: string;
  vehicle: string;
  lastMessage: string;
  time: string;
  unread: boolean;
  avatar: string;
}

const mockConversations: Conversation[] = [];

const mockMessages: Message[] = [];

export default function MessagesPage() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [selectedConv, setSelectedConv] = useState<string>(mockConversations[0]?.id || "");
  const [messageText, setMessageText] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const selectedConversation = mockConversations.find(c => c.id === selectedConv);

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1 mt-20 px-12 pb-20 fade-in">
        <div className="max-w-7xl mx-auto overflow-visible pt-8">
          <h1 className="text-6xl md:text-7xl font-bold mb-8 gradient-text leading-[1.15] pb-2" style={{ textShadow: '0 0 40px rgba(99, 102, 241, 0.5), 0 0 80px rgba(139, 92, 246, 0.3)' }}>Messages</h1>

          <div className={cn(
            "rounded-2xl overflow-hidden flex h-[700px] scale-in",
            theme === "dark" ? "bg-card" : "bg-white"
          )}>
            {/* Conversations List */}
            <div className="w-80 border-r border-border/50 flex flex-col">
              {/* Search */}
              <div className="p-4 border-b border-border/50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                  />
                </div>
              </div>

              {/* Conversation List */}
              <div className="flex-1 overflow-y-auto">
                {mockConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConv(conv.id)}
                    className={cn(
                      "w-full p-4 border-b border-border/50 text-left transition-all duration-200 hover:scale-[1.02]",
                      selectedConv === conv.id
                        ? "bg-secondary/50"
                        : "hover:bg-secondary/30"
                    )}
                  >
                    <div className="flex gap-3">
                      <img
                        src={conv.avatar}
                        alt={conv.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-semibold truncate">{conv.name}</h3>
                          <span className="text-xs text-muted-foreground">{conv.time}</span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate mb-1">
                          {conv.vehicle}
                        </p>
                        <p className="text-sm truncate">
                          {conv.lastMessage}
                        </p>
                      </div>
                      {conv.unread && (
                        <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
              {/* Chat Header */}
              {selectedConversation && (
                <div className="p-4 border-b border-border/50">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedConversation.avatar}
                      alt={selectedConversation.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <h3 className="font-semibold">{selectedConversation.name}</h3>
                      <p className="text-sm text-muted-foreground">{selectedConversation.vehicle}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {mockMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex",
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[70%] rounded-2xl px-4 py-3 scale-in",
                        msg.sender === "user"
                          ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white"
                          : theme === "dark"
                          ? "glass-dark"
                          : "glass-light"
                      )}
                    >
                      <p className="text-sm mb-1">{msg.text}</p>
                      <span className={cn(
                        "text-xs",
                        msg.sender === "user" ? "text-white/70" : "text-muted-foreground"
                      )}>
                        {msg.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-border/50">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.01]"
                  />
                  <button className="p-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 hover:scale-110 active:scale-95 transition-all duration-200">
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

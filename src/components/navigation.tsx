"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun, Menu, X, Home, Search, MessageSquare, Calendar, User, LogOut, Car } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { AuthModal } from "@/components/auth-modal";
import { themes } from "@/lib/themes";

const navLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Search },
  { href: "/new-messages", label: "Messages", icon: MessageSquare, protected: true },
  { href: "/appointments", label: "Appointments", icon: Calendar, protected: true },
  { href: "/garage", label: "My Garage", icon: Car, protected: true },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [scrollOpacity, setScrollOpacity] = useState(1);
  const [isAtTop, setIsAtTop] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  useEffect(() => {
    setMounted(true);
    
    // Check current user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const fadeDistance = 200; // Fade out over first 200px of scroll
      
      // Calculate smooth opacity fade
      const opacity = Math.max(0, 1 - (scrollTop / fadeDistance));
      setScrollOpacity(opacity);
      
      // Check if at top (with small threshold)
      setIsAtTop(scrollTop < 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (link: typeof navLinks[0], e: React.MouseEvent) => {
    // If nav is faded out, prevent clicks
    if (scrollOpacity < 0.1) {
      e.preventDefault();
      return;
    }
    
    // Normal protected route check
    if (link.protected && !user) {
      e.preventDefault();
      setAuthModalOpen(true);
    }
  };

  const handleProfileClick = (e: React.MouseEvent) => {
    // If nav is faded out, prevent clicks
    if (scrollOpacity < 0.1) {
      e.preventDefault();
      return;
    }
    
    if (user) {
      router.push("/profile");
    } else {
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      <nav 
        className="fixed top-0 left-0 right-0 z-50 px-8 py-6 transition-opacity duration-300"
        style={{ 
          opacity: scrollOpacity,
          pointerEvents: scrollOpacity < 0.1 ? 'none' : 'auto'
        }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="text-3xl font-light tracking-tight bg-gradient-to-r from-pink-500 to-red-600 bg-clip-text text-transparent transition-all duration-200 hover:scale-105 active:scale-95">
            Carly
          </Link>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(link, e)}
                className={cn(
                  "text-sm font-medium tracking-wide transition-all duration-200",
                  pathname === link.href
                    ? ""
                    : "hover:opacity-80"
                )}
                style={{
                  color: pathname === link.href ? currentTheme.text.brand : currentTheme.text.primary
                }}
              >
                {link.label}
              </Link>
            ))}

            {/* Profile Button */}
            <button
              onClick={handleProfileClick}
              className={cn(
                "text-sm font-medium tracking-wide transition-all duration-200",
                pathname === "/profile"
                  ? ""
                  : "hover:opacity-80"
              )}
              style={{
                color: pathname === "/profile" ? currentTheme.text.brand : currentTheme.text.primary
              }}
            >
              Profile
            </button>

            {/* Theme Toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 rounded-full hover:bg-secondary/50 transition-all duration-200 hover:scale-110 active:scale-95 hover:rotate-12"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? (
                  <Sun className="w-5 h-5 transition-transform duration-300" />
                ) : (
                  <Moon className="w-5 h-5 transition-transform duration-300" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div 
            className="lg:hidden backdrop-blur-md"
            style={{
              borderTopWidth: '1px',
              borderColor: currentTheme.border.default,
              backgroundColor: `${currentTheme.bg.primary}f2`
            }}
          >
            <div className="px-4 py-4 space-y-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href || (link.href !== "/" && pathname?.startsWith(link.href + "/"));
                
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={(e) => {
                      handleNavClick(link, e);
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200"
                    style={{
                      backgroundColor: isActive ? `${currentTheme.text.brand}1a` : 'transparent',
                      color: isActive ? currentTheme.text.brand : currentTheme.text.secondary
                    }}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{link.label}</span>
                  </Link>
                );
              })}
              
              {/* Profile Button */}
              <button
                onClick={(e) => {
                  handleProfileClick(e);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200"
                style={{
                  backgroundColor: pathname === "/profile" ? `${currentTheme.text.brand}1a` : 'transparent',
                  color: pathname === "/profile" ? currentTheme.text.brand : currentTheme.text.secondary
                }}
              >
                <User className="w-4 h-4" />
                <span className="text-sm font-medium">Profile</span>
              </button>

              {/* Theme Toggle */}
              {mounted && (
                <button
                  onClick={() => {
                    setTheme(theme === "dark" ? "light" : "dark");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200"
                  style={{
                    color: currentTheme.text.secondary
                  }}
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-4 h-4" />
                      <span className="text-sm font-medium">Light Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4" />
                      <span className="text-sm font-medium">Dark Mode</span>
                    </>
                  )}
                </button>
              )}

              {/* Logout Button */}
              {user && (
                <button
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setMobileMenuOpen(false);
                    router.refresh();
                  }}
                  className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200"
                  style={{
                    color: currentTheme.text.secondary
                  }}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm font-medium">Log out</span>
                </button>
              )}
            </div>
          </div>
        )}
      </nav>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => router.refresh()}
      />
      
      {/* Scroll to Top Button */}
      {!isAtTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={cn(
            "fixed bottom-8 right-8 z-50 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95",
            theme === "dark"
              ? "bg-gradient-to-br from-red-500/20 to-yellow-500/20 backdrop-blur-lg border border-yellow-500/30 hover:shadow-[0_0_20px_rgba(139,92,246,0.4)]"
              : "bg-white/80 backdrop-blur-lg border border-yellow-500/20 shadow-lg hover:shadow-xl"
          )}
          aria-label="Scroll to top"
        >
          <svg 
            className="w-6 h-6 text-foreground" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M5 15l7-7 7 7" 
            />
          </svg>
        </button>
      )}
    </>
  );
}

export default Navigation;

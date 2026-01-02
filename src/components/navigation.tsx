"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { AuthModal } from "@/components/auth-modal";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/messages", label: "Messages", protected: true },
  { href: "/appointments", label: "Appointments", protected: true },
  { href: "/garage", label: "My Garage", protected: true },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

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

  const handleNavClick = (link: typeof navLinks[0], e: React.MouseEvent) => {
    if (link.protected && !user) {
      e.preventDefault();
      setAuthModalOpen(true);
    }
  };

  const handleProfileClick = () => {
    if (user) {
      router.push("/profile");
    } else {
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 px-8 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="text-2xl font-bold gradient-text transition-all duration-200 hover:scale-105 active:scale-95">
            Carly
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(link, e)}
                className={cn(
                  "text-sm font-medium tracking-wide transition-all duration-200",
                  pathname === link.href
                    ? "gradient-text"
                    : "text-foreground/80 hover:text-foreground hover:gradient-text"
                )}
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
                  ? "gradient-text"
                  : "text-foreground/80 hover:text-foreground hover:gradient-text"
              )}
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
      </nav>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => router.refresh()}
      />
    </>
  );
}

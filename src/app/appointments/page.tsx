"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Calendar } from "lucide-react";
import { useTheme } from "next-themes";

export default function AppointmentsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/");
    } else {
      setUser(user);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1 relative">
        <div className="mt-20 px-12 pb-20 fade-in">
          <div className="max-w-7xl mx-auto overflow-visible pt-8">
          {/* Appointments List */}
          <div className="flex items-center justify-center py-20">
            <div 
              className="relative overflow-hidden rounded-3xl border p-16 backdrop-blur-sm max-w-md w-full"
              style={{
                background: theme === "dark" 
                  ? 'rgba(255, 255, 255, 0.05)' 
                  : 'rgba(255, 255, 255, 0.6)',
                borderColor: theme === "dark"
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(255, 255, 255, 0.4)',
                boxShadow: theme === "dark"
                  ? 'inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 8px 32px rgba(0, 0, 0, 0.4)'
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 4px 24px rgba(0, 0, 0, 0.08)'
              }}
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div 
                  className="p-6 rounded-2xl backdrop-blur-xl"
                  style={{
                    background: theme === "dark"
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(255, 255, 255, 0.4)',
                    border: `1px solid ${theme === "dark" ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.5)'}`,
                  }}
                >
                  <Calendar className="w-12 h-12 text-muted-foreground" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-light text-foreground">
                    No Appointments Scheduled
                  </h3>
                  <p className="text-muted-foreground">
                    Schedule your first appointment with a dealer
                  </p>
                </div>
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

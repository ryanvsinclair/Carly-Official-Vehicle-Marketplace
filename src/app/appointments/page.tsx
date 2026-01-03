"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AppointmentsPage() {
  const router = useRouter();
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
    <div className="min-h-screen">
      <Navigation />
      
      <main className="flex-1 mt-20 px-12 pb-20 fade-in">
        <div className="max-w-7xl mx-auto overflow-visible pt-8">
          <h1 className="text-6xl md:text-7xl font-bold mb-8 gradient-text leading-[1.15] pb-2" style={{ textShadow: '0 0 40px rgba(99, 102, 241, 0.5), 0 0 80px rgba(139, 92, 246, 0.3)' }}>
            Appointments
          </h1>
        </div>

        <div className="max-w-7xl mx-auto">
          {/* Appointments List */}
          <div className="space-y-4 scale-in">
            <p className="text-muted-foreground text-center py-12">
              No appointments scheduled
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

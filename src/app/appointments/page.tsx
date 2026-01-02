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
      
      <main className="max-w-7xl mx-auto px-8 py-20 mt-24 fade-in">
        <div className="mb-12">
          <h1 className="text-5xl font-bold mb-4 gradient-text">
            Appointments
          </h1>
          <p className="text-lg text-muted-foreground">
            Manage your test drive appointments
          </p>
        </div>

        {/* Appointments List */}
        <div className="space-y-4 scale-in">
          <p className="text-muted-foreground text-center py-12">
            No appointments scheduled
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}

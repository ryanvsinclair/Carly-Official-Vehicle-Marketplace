"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function GaragePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("saved");

  const tabs = [
    { id: "saved", label: "Saved" },
    { id: "personal", label: "Personal" },
  ];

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
            My Garage
          </h1>
          <p className="text-lg text-muted-foreground">
            Manage your vehicles
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-8 border-b border-border/50">
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{ animationDelay: `${index * 50}ms` }}
              className={`px-6 py-3 font-medium transition-all duration-200 relative hover:scale-105 fade-in ${
                activeTab === tab.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 scale-in" />
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="mt-8 fade-up">
          {activeTab === "saved" && (
            <div>
              <p className="text-muted-foreground mb-4">Saved vehicles from public marketplace</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <p className="text-muted-foreground col-span-full text-center py-12">
                  No saved vehicles yet
                </p>
              </div>
            </div>
          )}
          
          {activeTab === "personal" && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <p className="text-muted-foreground">Your staging area for listing creation</p>
                <button className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200">
                  Upload Vehicle
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <p className="text-muted-foreground col-span-full text-center py-12">
                  No vehicles in staging
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

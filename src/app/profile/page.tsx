"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Mail, Phone, MapPin, Bell, Shield, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailUpdateLoading, setEmailUpdateLoading] = useState(false);
  const [emailUpdateMessage, setEmailUpdateMessage] = useState("");
  const [emailUpdateError, setEmailUpdateError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordUpdateLoading, setPasswordUpdateLoading] = useState(false);
  const [passwordUpdateMessage, setPasswordUpdateMessage] = useState("");
  const [passwordUpdateError, setPasswordUpdateError] = useState("");

  useEffect(() => {
    setMounted(true);
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/");
    } else {
      setUser(user);
      
      // Fetch profile data
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      setProfile(profileData);
      setName(profileData?.name || "");
      setPhone(profileData?.phone || "");
    }
    setLoading(false);
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    
    setSaving(true);
    
    const { error } = await supabase
      .from('profiles')
      .update({ 
        name,
        phone,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);
    
    if (!error) {
      setProfile({ ...profile, name, phone });
    }
    
    setSaving(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || newEmail === user?.email) return;
    
    setEmailUpdateLoading(true);
    setEmailUpdateError("");
    setEmailUpdateMessage("");

    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      });
      
      if (error) throw error;
      
      setEmailUpdateMessage("Confirmation email sent! Please check your inbox to verify your new email address.");
      setNewEmail("");
    } catch (err: any) {
      setEmailUpdateError(err.message);
    } finally {
      setEmailUpdateLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordUpdateLoading(true);
    setPasswordUpdateError("");
    setPasswordUpdateMessage("");

    try {
      if (newPassword !== confirmPassword) {
        throw new Error("New passwords do not match");
      }

      if (newPassword.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
      
      setPasswordUpdateMessage("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordUpdateError(err.message);
    } finally {
      setPasswordUpdateLoading(false);
    }
  };

  if (!mounted || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1 mt-20 px-12 pb-20 fade-in">
        <div className="max-w-7xl mx-auto overflow-visible pt-8">
          <h1 className="text-6xl md:text-7xl font-bold mb-8 gradient-text leading-[1.15] pb-2" style={{ textShadow: '0 0 40px rgba(99, 102, 241, 0.5), 0 0 80px rgba(139, 92, 246, 0.3)' }}>Profile</h1>
        </div>

        <div className="max-w-5xl mx-auto">
          <Tabs defaultValue="account" className="w-full">
            <TabsList className="mb-8">
              <TabsTrigger value="account" className="px-8 py-3 transition-all duration-200 hover:scale-105">
                Account
              </TabsTrigger>
              <TabsTrigger value="preferences" className="px-8 py-3 transition-all duration-200 hover:scale-105">
                Preferences
              </TabsTrigger>
              <TabsTrigger value="security" className="px-8 py-3 transition-all duration-200 hover:scale-105">
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="account">
              <div
                className={cn(
                  "rounded-2xl p-8 scale-in",
                  theme === "dark" ? "bg-card" : "bg-white"
                )}
              >
                {/* Profile Picture */}
                <div className="flex items-center gap-6 mb-8 pb-8 border-b border-border/50">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">
                    {profile?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-2">{profile?.name || user?.email || "User"}</h2>
                    <button className="text-sm text-primary hover:underline transition-all duration-200 hover:scale-105">
                      Change profile picture
                    </button>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl border border-border hover:bg-secondary/50 transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>

                {/* Form Fields */}
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2">
                        <User className="w-4 h-4" />
                        Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2">
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-2">
                      <Mail className="w-4 h-4" />
                      Current Email
                    </label>
                    <input
                      type="email"
                      defaultValue={user?.email || ""}
                      disabled
                      className="w-full px-4 py-3 rounded-xl bg-secondary/30 border border-border/50 outline-none cursor-not-allowed opacity-70"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-2">
                      <Mail className="w-4 h-4" />
                      Update Email
                    </label>
                    <form onSubmit={handleUpdateEmail} className="flex gap-2">
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="Enter new email address"
                        className="flex-1 px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                      />
                      <button
                        type="submit"
                        disabled={emailUpdateLoading || !newEmail}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 whitespace-nowrap"
                      >
                        {emailUpdateLoading ? "Updating..." : "Update"}
                      </button>
                    </form>
                    {emailUpdateMessage && (
                      <p className="mt-2 text-sm text-green-500 fade-in">{emailUpdateMessage}</p>
                    )}
                    {emailUpdateError && (
                      <p className="mt-2 text-sm text-red-500 fade-in">{emailUpdateError}</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-4 mt-8">
                  <button 
                    onClick={() => {
                      setName(profile?.name || "");
                      setPhone(profile?.phone || "");
                    }}
                    className="px-6 py-3 rounded-xl border border-border hover:bg-secondary/50 transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleUpdateProfile}
                    disabled={saving}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="preferences">
              <div
                className={cn(
                  "rounded-2xl p-8",
                  theme === "dark" ? "bg-card" : "bg-white"
                )}
              >
                <div className="space-y-6">
                  {/* Notifications */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Bell className="w-5 h-5" />
                      <h3 className="text-xl font-bold">Notifications</h3>
                    </div>
                    <div className="space-y-4">
                      {[
                        { label: "Email notifications", description: "Receive updates via email" },
                        { label: "New messages", description: "Get notified of new messages" },
                        { label: "Price alerts", description: "Alert when saved vehicles change price" },
                        { label: "Appointment reminders", description: "Reminders for upcoming test drives" },
                      ].map((item) => (
                        <label key={item.label} className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 cursor-pointer">
                          <div>
                            <p className="font-medium">{item.label}</p>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                          </div>
                          <input
                            type="checkbox"
                            defaultChecked
                            className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Theme */}
                  <div>
                    <h3 className="text-xl font-bold mb-4">Display Theme</h3>
                    <div className="text-sm text-muted-foreground mb-2">
                      Theme is controlled by the toggle in the navigation bar
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="security">
              <div
                className={cn(
                  "rounded-2xl p-8",
                  theme === "dark" ? "bg-card" : "bg-white"
                )}
              >
                <form onSubmit={handleUpdatePassword} className="space-y-8">
                  {/* Password */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Shield className="w-5 h-5" />
                      <h3 className="text-xl font-bold">Change Password</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">
                          Current Password
                        </label>
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">
                          New Password
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 focus:scale-[1.02]"
                          required
                        />
                      </div>
                    </div>
                    
                    {passwordUpdateMessage && (
                      <p className="mt-4 text-sm text-green-500 fade-in">{passwordUpdateMessage}</p>
                    )}
                    {passwordUpdateError && (
                      <p className="mt-4 text-sm text-red-500 fade-in">{passwordUpdateError}</p>
                    )}
                  </div>

                  {/* Two Factor */}
                  <div>
                    <div className="flex items-center justify-between p-6 rounded-xl bg-secondary/30">
                      <div>
                        <h3 className="text-lg font-bold mb-1">Two-Factor Authentication</h3>
                        <p className="text-sm text-muted-foreground">
                          Add an extra layer of security to your account
                        </p>
                      </div>
                      <button type="button" className="px-6 py-2 rounded-lg border border-border hover:bg-secondary/50 transition-colors">
                        Enable
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button 
                      type="submit"
                      disabled={passwordUpdateLoading || !newPassword || !confirmPassword}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {passwordUpdateLoading ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </form>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
}

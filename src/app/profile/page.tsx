"use client";

import { Navigation } from "@/components/navigation";
import { User, Mail, Phone, Bell, Shield, LogOut, ChevronDown } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { themes } from "@/lib/themes";
import { Footer } from "@/components/footer";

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
  const [activeTab, setActiveTab] = useState("account");

  const accountRef = useRef<HTMLDivElement>(null);
  const preferencesRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const securityRef = useRef<HTMLDivElement>(null);

  // Smart Preferences State
  const [preferredBodyTypes, setPreferredBodyTypes] = useState<string[]>([]);
  const [preferredFuelTypes, setPreferredFuelTypes] = useState<string[]>([]);
  const [preferredDrivetrains, setPreferredDrivetrains] = useState<string[]>([]);
  const [preferredTransmissions, setPreferredTransmissions] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 150000]);
  const [mileageRange, setMileageRange] = useState<[number, number]>([0, 200000]);
  const [preferLowerMileage, setPreferLowerMileage] = useState(false);
  const [preferNewerYears, setPreferNewerYears] = useState(false);
  const [sellerPreference, setSellerPreference] = useState<string>("");
  const [preferWarranty, setPreferWarranty] = useState(false);
  const [preferFullHistory, setPreferFullHistory] = useState(false);
  const [preferRecentListings, setPreferRecentListings] = useState(false);
  const [travelWillingness, setTravelWillingness] = useState<string>("medium");

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set([]));

  // Notification Preferences State
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [newMessages, setNewMessages] = useState(true);
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [appointmentReminders, setAppointmentReminders] = useState(true);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(section)) {
        newSet.delete(section);
      } else {
        newSet.add(section);
      }
      return newSet;
    });
  };

  useEffect(() => {
    setMounted(true);
    checkUser();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;

      if (securityRef.current && scrollPosition >= securityRef.current.offsetTop) {
        setActiveTab("security");
      } else if (notificationsRef.current && scrollPosition >= notificationsRef.current.offsetTop) {
        setActiveTab("notifications");
      } else if (preferencesRef.current && scrollPosition >= preferencesRef.current.offsetTop) {
        setActiveTab("preferences");
      } else {
        setActiveTab("account");
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
      
      // Load smart preferences
      if (profileData?.smart_preferences) {
        const prefs = profileData.smart_preferences;
        setPreferredBodyTypes(prefs.bodyTypes || []);
        setPreferredFuelTypes(prefs.fuelTypes || []);
        setPreferredDrivetrains(prefs.drivetrain || []);
        setPreferredTransmissions(prefs.transmission || []);
        setPriceRange(prefs.priceRange ? [prefs.priceRange.min || 0, prefs.priceRange.max || 150000] : [0, 150000]);
        setMileageRange(prefs.mileageRange ? [prefs.mileageRange.min || 0, prefs.mileageRange.max || 200000] : [0, 200000]);
        setPreferLowerMileage(prefs.preferLowerMileage || false);
        setPreferNewerYears(prefs.preferNewer || false);
        setSellerPreference(prefs.sellerType || "");
        setPreferWarranty(prefs.preferWarranty || false);
        setPreferFullHistory(prefs.preferFullHistory || false);
        setPreferRecentListings(prefs.preferRecentListings || false);
        setTravelWillingness(prefs.travelRadius || "medium");
      }

      // Load notification preferences (default to true if not set)
      if (profileData?.notification_preferences) {
        const notifPrefs = profileData.notification_preferences;
        setEmailNotifications(notifPrefs.email_notifications !== false);
        setNewMessages(notifPrefs.new_messages !== false);
        setPriceAlerts(notifPrefs.price_alerts !== false);
        setAppointmentReminders(notifPrefs.appointment_reminders !== false);
      }
    }
    setLoading(false);
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    
    setSaving(true);
    
    // Update profile (name and phone)
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ 
        name,
        phone,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);
    
    if (!profileError) {
      setProfile({ ...profile, name, phone });
    }

    // Update email if changed
    if (newEmail && newEmail !== user.email) {
      setEmailUpdateLoading(true);
      const { error: emailError } = await supabase.auth.updateUser({
        email: newEmail,
      });

      if (emailError) {
        setEmailUpdateError(emailError.message);
        setEmailUpdateMessage("");
      } else {
        setEmailUpdateMessage("Email update link sent! Check your inbox.");
        setEmailUpdateError("");
        setNewEmail("");
      }
      setEmailUpdateLoading(false);
    }
    
    setSaving(false);
  };

  const handleSaveSmartPreferences = async () => {
    if (!user) return;
    
    setSaving(true);
    
    const smartPreferences = {
      bodyTypes: preferredBodyTypes,
      fuelTypes: preferredFuelTypes,
      drivetrain: preferredDrivetrains,
      transmission: preferredTransmissions,
      priceRange: { min: priceRange[0], max: priceRange[1] },
      mileageRange: { min: mileageRange[0], max: mileageRange[1] },
      preferNewer: preferNewerYears,
      preferLowerMileage,
      sellerType: sellerPreference,
      preferWarranty,
      preferFullHistory,
      preferRecentListings,
      travelRadius: travelWillingness,
    };
    
    const { error } = await supabase
      .from('profiles')
      .update({ 
        smart_preferences: smartPreferences,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);
    
    if (!error) {
      setProfile({ ...profile, smart_preferences: smartPreferences });
    }
    
    setSaving(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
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

  if (!user || !mounted) return null;

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: currentTheme.bg.primary }}>
      <Navigation />
      
      <main className="flex-1 relative">
        <div className="mt-20 px-12 pb-20 fade-in">
          <div className="max-w-5xl mx-auto overflow-visible pt-8">
            {/* Fixed Navigation Tabs */}
            <div 
              className="sticky top-20 z-10 mb-8 rounded-xl p-2 flex gap-2"
              style={{ backgroundColor: currentTheme.bg.secondary }}
            >
              <button
                onClick={() => scrollToSection(accountRef)}
                className={`flex-1 px-8 py-3 rounded-lg transition-all duration-200 hover:scale-105 font-medium ${
                  activeTab === "account" ? "shadow-sm" : ""
                }`}
                style={{
                  backgroundColor: activeTab === "account" ? currentTheme.bg.card : "transparent",
                  color: activeTab === "account" ? currentTheme.text.brand : currentTheme.text.secondary,
                }}
              >
                Account
              </button>
              <button
                onClick={() => scrollToSection(preferencesRef)}
                className={`flex-1 px-8 py-3 rounded-lg transition-all duration-200 hover:scale-105 font-medium ${
                  activeTab === "preferences" ? "shadow-sm" : ""
                }`}
                style={{
                  backgroundColor: activeTab === "preferences" ? currentTheme.bg.card : "transparent",
                  color: activeTab === "preferences" ? currentTheme.text.brand : currentTheme.text.secondary,
                }}
              >
                Preferences
              </button>
              <button
                onClick={() => scrollToSection(notificationsRef)}
                className={`flex-1 px-8 py-3 rounded-lg transition-all duration-200 hover:scale-105 font-medium ${
                  activeTab === "notifications" ? "shadow-sm" : ""
                }`}
                style={{
                  backgroundColor: activeTab === "notifications" ? currentTheme.bg.card : "transparent",
                  color: activeTab === "notifications" ? currentTheme.text.brand : currentTheme.text.secondary,
                }}
              >
                Notifications
              </button>
              <button
                onClick={() => scrollToSection(securityRef)}
                className={`flex-1 px-8 py-3 rounded-lg transition-all duration-200 hover:scale-105 font-medium ${
                  activeTab === "security" ? "shadow-sm" : ""
                }`}
                style={{
                  backgroundColor: activeTab === "security" ? currentTheme.bg.card : "transparent",
                  color: activeTab === "security" ? currentTheme.text.brand : currentTheme.text.secondary,
                }}
              >
                Security
              </button>
            </div>

            {/* Account Section */}
            <div ref={accountRef} className="mb-12 scroll-mt-40">
              <div
                className="rounded-2xl p-8 scale-in"
                style={{ backgroundColor: currentTheme.bg.card }}
              >
                {/* Profile Picture */}
                <div className="flex items-center gap-6 mb-8 pb-8 border-b" style={{ borderColor: currentTheme.border.default }}>
                  <div 
                    className="w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-bold"
                    style={{ backgroundColor: currentTheme.badge.bg }}
                  >
                    {profile?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-2" style={{ color: currentTheme.text.primary }}>{profile?.name || user?.email || "User"}</h2>
                    <button className="text-sm transition-all duration-200 hover:scale-105" style={{ color: currentTheme.text.brand }}>
                      Change profile picture
                    </button>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl border transition-all duration-200 hover:scale-105 active:scale-95"
                    style={{
                      borderColor: currentTheme.border.default,
                      backgroundColor: 'transparent',
                      color: currentTheme.text.primary,
                    }}
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>

                {/* Form Fields */}
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: currentTheme.text.primary }}>
                        <User className="w-4 h-4" />
                        Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 focus:scale-[1.02]"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                          color: currentTheme.text.primary,
                        }}
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: currentTheme.text.primary }}>
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 focus:scale-[1.02]"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                          color: currentTheme.text.primary,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: currentTheme.text.primary }}>
                      <Mail className="w-4 h-4" />
                      Current Email
                    </label>
                    <input
                      type="email"
                      defaultValue={user?.email || ""}
                      disabled
                      className="w-full px-4 py-3 rounded-xl border outline-none cursor-not-allowed opacity-70"
                      style={{
                        backgroundColor: currentTheme.bg.secondary,
                        borderColor: currentTheme.border.default,
                        color: currentTheme.text.muted,
                      }}
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: currentTheme.text.primary }}>
                      <Mail className="w-4 h-4" />
                      Update Email
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="Enter new email address"
                      className="w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 focus:scale-[1.02]"
                      style={{
                        backgroundColor: currentTheme.bg.secondary,
                        borderColor: currentTheme.border.default,
                        color: currentTheme.text.primary,
                      }}
                    />
                  </div>
                    {emailUpdateMessage && (
                      <p className="mt-2 text-sm fade-in" style={{ color: 'rgb(34, 197, 94)' }}>{emailUpdateMessage}</p>
                    )}
                    {emailUpdateError && (
                      <p className="mt-2 text-sm fade-in" style={{ color: 'rgb(220, 38, 38)' }}>{emailUpdateError}</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end mt-8">
                  <button 
                    onClick={handleUpdateProfile}
                    disabled={saving}
                    className="px-6 py-3 rounded-xl text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    style={{
                      backgroundColor: currentTheme.badge.bg,
                    }}
                  >
                    {saving ? "Updating..." : "Update"}
                  </button>
                </div>
              </div>
            </div>

            {/* Preferences Section */}
            <div ref={preferencesRef} className="mb-12 scroll-mt-40">
              <div
                className="rounded-2xl p-8"
                style={{ backgroundColor: currentTheme.bg.card }}
              >
                <div className="space-y-8">
                  {/* Smart Vehicle Preferences */}
                  <div>
                    <h2 className="text-2xl font-bold mb-2" style={{ color: currentTheme.text.primary }}>
                      Smart Vehicle Preferences
                    </h2>
                    <p className="text-sm mb-6" style={{ color: currentTheme.text.secondary }}>
                      Personalize what we show you on Explore. These preferences help us suggest vehicles you'll love — they don't limit what you can see.
                    </p>

                    <div className="space-y-4">
                      {/* Body Types */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("body")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Preferred Body Types
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("body") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("body") ? "500px" : "0",
                            opacity: expandedSections.has("body") ? 1 : 0,
                          }}
                        >
                          <div className="flex flex-wrap gap-2 mt-4">
                            {["SUV", "Sedan", "Truck", "Coupe", "Hatchback", "Wagon", "Van", "Convertible"].map((type) => (
                              <button
                                key={type}
                                onClick={() => {
                                  setPreferredBodyTypes(prev =>
                                    prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
                                  );
                                }}
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105"
                                style={{
                                  backgroundColor: preferredBodyTypes.includes(type) ? currentTheme.badge.bg : currentTheme.bg.card,
                                  color: preferredBodyTypes.includes(type) ? currentTheme.badge.text : currentTheme.text.secondary,
                                  border: `1px solid ${currentTheme.border.default}`,
                                }}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Fuel Types */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("fuel")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Preferred Fuel Types
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("fuel") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("fuel") ? "500px" : "0",
                            opacity: expandedSections.has("fuel") ? 1 : 0,
                          }}
                        >
                          <div className="flex flex-wrap gap-2 mt-4">
                            {["Gas", "Hybrid", "Electric", "Plug-in Hybrid", "Diesel"].map((type) => (
                              <button
                                key={type}
                                onClick={() => {
                                  setPreferredFuelTypes(prev =>
                                    prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
                                  );
                                }}
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105"
                                style={{
                                  backgroundColor: preferredFuelTypes.includes(type) ? currentTheme.badge.bg : currentTheme.bg.card,
                                  color: preferredFuelTypes.includes(type) ? currentTheme.badge.text : currentTheme.text.secondary,
                                  border: `1px solid ${currentTheme.border.default}`,
                                }}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Drivetrain */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("drivetrain")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Preferred Drivetrain
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("drivetrain") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("drivetrain") ? "500px" : "0",
                            opacity: expandedSections.has("drivetrain") ? 1 : 0,
                          }}
                        >
                          <div className="flex flex-wrap gap-2 mt-4">
                            {["AWD", "FWD", "RWD", "4WD"].map((type) => (
                              <button
                                key={type}
                                onClick={() => {
                                  setPreferredDrivetrains(prev =>
                                    prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
                                  );
                                }}
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105"
                                style={{
                                  backgroundColor: preferredDrivetrains.includes(type) ? currentTheme.badge.bg : currentTheme.bg.card,
                                  color: preferredDrivetrains.includes(type) ? currentTheme.badge.text : currentTheme.text.secondary,
                                  border: `1px solid ${currentTheme.border.default}`,
                                }}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Transmission */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("transmission")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Preferred Transmission
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("transmission") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("transmission") ? "500px" : "0",
                            opacity: expandedSections.has("transmission") ? 1 : 0,
                          }}
                        >
                          <div className="flex flex-wrap gap-2 mt-4">
                            {["Automatic", "Manual"].map((type) => (
                              <button
                                key={type}
                                onClick={() => {
                                  setPreferredTransmissions(prev =>
                                    prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
                                  );
                                }}
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105"
                                style={{
                                  backgroundColor: preferredTransmissions.includes(type) ? currentTheme.badge.bg : currentTheme.bg.card,
                                  color: preferredTransmissions.includes(type) ? currentTheme.badge.text : currentTheme.text.secondary,
                                  border: `1px solid ${currentTheme.border.default}`,
                                }}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Price & Mileage Sensitivity */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("price")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Price & Mileage Sensitivity
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("price") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("price") ? "800px" : "0",
                            opacity: expandedSections.has("price") ? 1 : 0,
                          }}
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            <div>
                              <label className="text-sm font-semibold mb-3 block" style={{ color: currentTheme.text.primary }}>
                                Price Sensitivity
                              </label>
                              <div className="space-y-3">
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    value={priceRange[0]}
                                    onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                                    placeholder="Min"
                                    className="flex-1 px-3 py-2 rounded-lg text-sm border outline-none"
                                    style={{
                                      backgroundColor: currentTheme.bg.card,
                                      borderColor: currentTheme.border.default,
                                      color: currentTheme.text.primary,
                                    }}
                                  />
                                  <input
                                    type="number"
                                    value={priceRange[1]}
                                    onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                                    placeholder="Max"
                                    className="flex-1 px-3 py-2 rounded-lg text-sm border outline-none"
                                    style={{
                                      backgroundColor: currentTheme.bg.card,
                                      borderColor: currentTheme.border.default,
                                      color: currentTheme.text.primary,
                                    }}
                                  />
                                </div>
                                <label className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={preferNewerYears}
                                    onChange={(e) => setPreferNewerYears(e.target.checked)}
                                    className="w-4 h-4 rounded"
                                    style={{ accentColor: currentTheme.badge.bg }}
                                  />
                                  <span className="text-sm" style={{ color: currentTheme.text.secondary }}>
                                    Prefer newer model years
                                  </span>
                                </label>
                              </div>
                            </div>

                            <div>
                              <label className="text-sm font-semibold mb-3 block" style={{ color: currentTheme.text.primary }}>
                                Mileage Sensitivity
                              </label>
                              <div className="space-y-3">
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    value={mileageRange[0]}
                                    onChange={(e) => setMileageRange([Number(e.target.value), mileageRange[1]])}
                                    placeholder="Min"
                                    className="flex-1 px-3 py-2 rounded-lg text-sm border outline-none"
                                    style={{
                                      backgroundColor: currentTheme.bg.card,
                                      borderColor: currentTheme.border.default,
                                      color: currentTheme.text.primary,
                                    }}
                                  />
                                  <input
                                    type="number"
                                    value={mileageRange[1]}
                                    onChange={(e) => setMileageRange([mileageRange[0], Number(e.target.value)])}
                                    placeholder="Max"
                                    className="flex-1 px-3 py-2 rounded-lg text-sm border outline-none"
                                    style={{
                                      backgroundColor: currentTheme.bg.card,
                                      borderColor: currentTheme.border.default,
                                      color: currentTheme.text.primary,
                                    }}
                                  />
                                </div>
                                <label className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={preferLowerMileage}
                                    onChange={(e) => setPreferLowerMileage(e.target.checked)}
                                    className="w-4 h-4 rounded"
                                    style={{ accentColor: currentTheme.badge.bg }}
                                  />
                                  <span className="text-sm" style={{ color: currentTheme.text.secondary }}>
                                    Prefer lower mileage vehicles
                                  </span>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Seller & Experience */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("seller")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Seller & Experience Preferences
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("seller") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("seller") ? "600px" : "0",
                            opacity: expandedSections.has("seller") ? 1 : 0,
                          }}
                        >
                          <div className="space-y-3 mt-4">
                            <div className="flex flex-wrap gap-2">
                              {["Dealers", "Private Sellers", "No Preference"].map((type) => (
                                <button
                                  key={type}
                                  onClick={() => setSellerPreference(sellerPreference === type ? "" : type)}
                                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105"
                                  style={{
                                    backgroundColor: sellerPreference === type ? currentTheme.badge.bg : currentTheme.bg.card,
                                    color: sellerPreference === type ? currentTheme.badge.text : currentTheme.text.secondary,
                                    border: `1px solid ${currentTheme.border.default}`,
                                  }}
                                >
                                  {type}
                                </button>
                              ))}
                            </div>

                            <div className="space-y-2">
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={preferWarranty}
                                  onChange={(e) => setPreferWarranty(e.target.checked)}
                                  className="w-4 h-4 rounded"
                                  style={{ accentColor: currentTheme.badge.bg }}
                                />
                                <span className="text-sm" style={{ color: currentTheme.text.secondary }}>
                                  Prefer vehicles with warranty available
                                </span>
                              </label>
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={preferFullHistory}
                                  onChange={(e) => setPreferFullHistory(e.target.checked)}
                                  className="w-4 h-4 rounded"
                                  style={{ accentColor: currentTheme.badge.bg }}
                                />
                                <span className="text-sm" style={{ color: currentTheme.text.secondary }}>
                                  Prefer vehicles with full history
                                </span>
                              </label>
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={preferRecentListings}
                                  onChange={(e) => setPreferRecentListings(e.target.checked)}
                                  className="w-4 h-4 rounded"
                                  style={{ accentColor: currentTheme.badge.bg }}
                                />
                                <span className="text-sm" style={{ color: currentTheme.text.secondary }}>
                                  Prefer recently listed vehicles
                                </span>
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Travel Willingness */}
                      <div
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                        }}
                      >
                        <button
                          onClick={() => toggleSection("travel")}
                          className="w-full flex items-center justify-between"
                        >
                          <label className="text-sm font-semibold cursor-pointer" style={{ color: currentTheme.text.primary }}>
                            Willing to Travel
                          </label>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out ${expandedSections.has("travel") ? "rotate-180" : ""}`}
                            style={{ color: currentTheme.text.secondary }}
                          />
                        </button>
                        <div 
                          className="overflow-hidden transition-all duration-250 ease-out"
                          style={{
                            maxHeight: expandedSections.has("travel") ? "400px" : "0",
                            opacity: expandedSections.has("travel") ? 1 : 0,
                          }}
                        >
                          <div className="flex flex-wrap gap-2 mt-4">
                            {[
                              { value: "short", label: "Short Distance" },
                              { value: "medium", label: "Medium Distance" },
                              { value: "anywhere", label: "Anywhere" },
                            ].map((option) => (
                              <button
                                key={option.value}
                                onClick={() => setTravelWillingness(option.value)}
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105"
                                style={{
                                  backgroundColor: travelWillingness === option.value ? currentTheme.badge.bg : currentTheme.bg.card,
                                  color: travelWillingness === option.value ? currentTheme.badge.text : currentTheme.text.secondary,
                                  border: `1px solid ${currentTheme.border.default}`,
                                }}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: currentTheme.bg.secondary }}>
                      <p className="text-xs" style={{ color: currentTheme.text.muted }}>
                        💡 These preferences help personalize your browsing experience. You can change them anytime, and they won't limit what inventory you can see.
                      </p>
                    </div>
                    
                    {/* Save Button */}
                    <div className="mt-6">
                      <button
                        onClick={handleSaveSmartPreferences}
                        disabled={saving}
                        className="w-full px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105"
                        style={{
                          backgroundColor: currentTheme.badge.bg,
                          color: currentTheme.badge.text,
                        }}
                      >
                        {saving ? "Saving..." : "Save Preferences"}
                      </button>
                    </div>
                  </div>

                  {/* Theme */}
                  <div>
                    <h3 className="text-xl font-bold mb-4" style={{ color: currentTheme.text.primary }}>Display Theme</h3>
                    <div className="text-sm mb-2" style={{ color: currentTheme.text.secondary }}>
                      Theme is controlled by the toggle in the navigation bar
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Notifications Section */}
            <div ref={notificationsRef} className="mb-12 scroll-mt-40">
              <div
                className="rounded-2xl p-8"
                style={{ backgroundColor: currentTheme.bg.card }}
              >
                <div className="space-y-6">
                  {/* Notifications */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Bell className="w-5 h-5" />
                      <h3 className="text-xl font-bold" style={{ color: currentTheme.text.primary }}>Notifications</h3>
                    </div>
                    <div className="space-y-4">
                      <label 
                        className="flex items-center justify-between p-4 rounded-xl cursor-pointer"
                        style={{ backgroundColor: currentTheme.bg.secondary }}
                      >
                        <div>
                          <p className="font-medium" style={{ color: currentTheme.text.primary }}>Email notifications</p>
                          <p className="text-sm" style={{ color: currentTheme.text.secondary }}>Receive updates via email</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={emailNotifications}
                          onChange={(e) => {
                            setEmailNotifications(e.target.checked);
                            handleNotificationToggle('email_notifications', e.target.checked);
                          }}
                          className="w-5 h-5 rounded-full border"
                          style={{
                            borderColor: currentTheme.border.default,
                            accentColor: currentTheme.badge.bg,
                          }}
                        />
                      </label>

                      <label 
                        className="flex items-center justify-between p-4 rounded-xl cursor-pointer"
                        style={{ backgroundColor: currentTheme.bg.secondary }}
                      >
                        <div>
                          <p className="font-medium" style={{ color: currentTheme.text.primary }}>New messages</p>
                          <p className="text-sm" style={{ color: currentTheme.text.secondary }}>Get notified of new messages</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={newMessages}
                          onChange={(e) => {
                            setNewMessages(e.target.checked);
                            handleNotificationToggle('new_messages', e.target.checked);
                          }}
                          className="w-5 h-5 rounded-full border"
                          style={{
                            borderColor: currentTheme.border.default,
                            accentColor: currentTheme.badge.bg,
                          }}
                        />
                      </label>

                      <label 
                        className="flex items-center justify-between p-4 rounded-xl cursor-pointer"
                        style={{ backgroundColor: currentTheme.bg.secondary }}
                      >
                        <div>
                          <p className="font-medium" style={{ color: currentTheme.text.primary }}>Price alerts</p>
                          <p className="text-sm" style={{ color: currentTheme.text.secondary }}>Alert when saved vehicles change price</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={priceAlerts}
                          onChange={(e) => {
                            setPriceAlerts(e.target.checked);
                            handleNotificationToggle('price_alerts', e.target.checked);
                          }}
                          className="w-5 h-5 rounded-full border"
                          style={{
                            borderColor: currentTheme.border.default,
                            accentColor: currentTheme.badge.bg,
                          }}
                        />
                      </label>

                      <label 
                        className="flex items-center justify-between p-4 rounded-xl cursor-pointer"
                        style={{ backgroundColor: currentTheme.bg.secondary }}
                      >
                        <div>
                          <p className="font-medium" style={{ color: currentTheme.text.primary }}>Appointment reminders</p>
                          <p className="text-sm" style={{ color: currentTheme.text.secondary }}>Reminders for upcoming test drives</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={appointmentReminders}
                          onChange={(e) => {
                            setAppointmentReminders(e.target.checked);
                            handleNotificationToggle('appointment_reminders', e.target.checked);
                          }}
                          className="w-5 h-5 rounded-full border"
                          style={{
                            borderColor: currentTheme.border.default,
                            accentColor: currentTheme.badge.bg,
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Section */}
            <div ref={securityRef} className="scroll-mt-40">
              <div
                className="rounded-2xl p-8"
                style={{ backgroundColor: currentTheme.bg.card }}
              >
                <form onSubmit={handleUpdatePassword} className="space-y-8">
                  {/* Password */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Shield className="w-5 h-5" />
                      <h3 className="text-xl font-bold" style={{ color: currentTheme.text.primary }}>Change Password</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block" style={{ color: currentTheme.text.primary }}>
                          Current Password
                        </label>
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 focus:scale-[1.02]"
                          style={{
                            backgroundColor: currentTheme.bg.secondary,
                            borderColor: currentTheme.border.default,
                            color: currentTheme.text.primary,
                          }}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block" style={{ color: currentTheme.text.primary }}>
                          New Password
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 focus:scale-[1.02]"
                          style={{
                            backgroundColor: currentTheme.bg.secondary,
                            borderColor: currentTheme.border.default,
                            color: currentTheme.text.primary,
                          }}
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block" style={{ color: currentTheme.text.primary }}>
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 focus:scale-[1.02]"
                          style={{
                            backgroundColor: currentTheme.bg.secondary,
                            borderColor: currentTheme.border.default,
                            color: currentTheme.text.primary,
                          }}
                          required
                        />
                      </div>
                    </div>
                    
                    {passwordUpdateMessage && (
                      <p className="mt-4 text-sm fade-in" style={{ color: 'rgb(34, 197, 94)' }}>{passwordUpdateMessage}</p>
                    )}
                    {passwordUpdateError && (
                      <p className="mt-4 text-sm fade-in" style={{ color: 'rgb(220, 38, 38)' }}>{passwordUpdateError}</p>
                    )}
                  </div>

                  {/* Two Factor */}
                  <div>
                    <div className="flex items-center justify-between p-6 rounded-xl" style={{ backgroundColor: currentTheme.bg.secondary }}>
                      <div>
                        <h3 className="text-lg font-bold mb-1" style={{ color: currentTheme.text.primary }}>Two-Factor Authentication</h3>
                        <p className="text-sm" style={{ color: currentTheme.text.secondary }}>
                          Add an extra layer of security to your account
                        </p>
                      </div>
                      <button 
                        type="button" 
                        className="px-6 py-2 rounded-lg border transition-colors"
                        style={{
                          borderColor: currentTheme.border.default,
                          color: currentTheme.text.primary,
                        }}
                      >
                        Enable
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button 
                      type="submit"
                      disabled={passwordUpdateLoading || !newPassword || !confirmPassword}
                      className="px-6 py-3 rounded-xl text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                      style={{
                        backgroundColor: currentTheme.badge.bg,
                      }}
                    >
                      {passwordUpdateLoading ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { Mail, Lock, User, MapPin } from "lucide-react";
import { autocompletePostalCodes, lookupPostalCode } from "@/lib/postal-codes";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { themes } from "@/lib/themes";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const { theme } = useTheme();
  const activeTheme = theme === "dark" ? themes.dark : themes.light;
  const [mounted, setMounted] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotEmail, setIsForgotEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [postalSuggestions, setPostalSuggestions] = useState<any[]>([]);
  const [cityOptions, setCityOptions] = useState<any[]>([]);
  const [selectedCity, setSelectedCity] = useState("");
  const [locationData, setLocationData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      if (isForgotEmail) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSuccessMessage("Password reset email sent! Check your inbox.");
        setTimeout(() => {
          setIsForgotEmail(false);
          setSuccessMessage("");
        }, 3000);
      } else if (isSignUp) {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match");
        }
        if (!locationData) {
          throw new Error("Please enter a valid postal code and select a city");
        }
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
              phone,
            },
          },
        });
        if (authError) throw authError;

        if (authData.user) {
          const { error: profileError } = await supabase
            .from("profiles")
            .update({
              postal_code: locationData.postal_code,
              city: locationData.city,
              province: locationData.province,
              country: locationData.country,
              latitude: locationData.latitude,
              longitude: locationData.longitude,
            })
            .eq("id", authData.user.id);

          if (profileError) throw profileError;
        }

        alert("Account created! Please log in with your new credentials.");
        setIsSignUp(false);
        setPassword("");
        setConfirmPassword("");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-md p-0 border-0 scale-in"
        style={{ backgroundColor: activeTheme.bg.card }}
      >
        <div className="p-8 fade-in">
          <h2 className="text-3xl font-bold mb-2" style={{ color: activeTheme.text.brand }}>
            {isForgotEmail ? "Reset Password" : isSignUp ? "Create Account" : "Welcome Back"}
          </h2>
          <p className="mb-8" style={{ color: activeTheme.text.secondary }}>
            {isForgotEmail
              ? "Enter your email to receive a password reset link"
              : isSignUp
              ? "Join Carly to access exclusive features"
              : "Sign in to continue to your account"}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-500 text-sm fade-in">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-lg bg-green-500/10 text-green-500 text-sm fade-in">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && !isForgotEmail && (
              <>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                    <User className="w-4 h-4" style={{ color: activeTheme.icon.secondary }} />
                    Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none transition-all duration-200 focus:scale-[1.02]"
                    style={{ 
                      backgroundColor: activeTheme.bg.secondary,
                      borderColor: activeTheme.border.default,
                      color: activeTheme.text.primary,
                      borderWidth: '1px',
                      borderStyle: 'solid'
                    }}
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                <Mail className="w-4 h-4" style={{ color: activeTheme.icon.secondary }} />
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none transition-all duration-200 focus:scale-[1.02]"
                style={{ 
                  backgroundColor: activeTheme.bg.secondary,
                  borderColor: activeTheme.border.default,
                  color: activeTheme.text.primary,
                  borderWidth: '1px',
                  borderStyle: 'solid'
                }}
                required
              />
            </div>

            {isSignUp && !isForgotEmail && (
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                  <User className="w-4 h-4" style={{ color: activeTheme.icon.secondary }} />
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none transition-all duration-200 focus:scale-[1.02]"
                  style={{ 
                    backgroundColor: activeTheme.bg.secondary,
                    borderColor: activeTheme.border.default,
                    color: activeTheme.text.primary,
                    borderWidth: '1px',
                    borderStyle: 'solid'
                  }}
                  required
                />
              </div>
            )}

            {isSignUp && !isForgotEmail && (
              <div className="relative">
                <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                  <MapPin className="w-4 h-4" style={{ color: activeTheme.icon.secondary }} />
                  Postal Code
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={async (e) => {
                    const value = e.target.value.toUpperCase();
                    setPostalCode(value);
                    setLocationData(null);
                    setSelectedCity("");
                    setCityOptions([]);
                    if (value.length >= 3) {
                      const results = await autocompletePostalCodes(value);
                      setPostalSuggestions(results);
                    } else {
                      setPostalSuggestions([]);
                    }
                  }}
                  className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none transition-all duration-200 focus:scale-[1.02]"
                  style={{ 
                    backgroundColor: activeTheme.bg.secondary,
                    borderColor: activeTheme.border.default,
                    color: activeTheme.text.primary,
                    borderWidth: '1px',
                    borderStyle: 'solid'
                  }}
                  placeholder="e.g., M5H 2N2"
                  required
                />
                {postalSuggestions.length > 0 && !locationData && cityOptions.length === 0 && (
                  <div 
                    className="absolute z-50 w-full mt-1 rounded-xl shadow-lg max-h-48 overflow-y-auto"
                    style={{ 
                      backgroundColor: activeTheme.bg.card,
                      borderColor: activeTheme.border.default,
                      borderWidth: '1px',
                      borderStyle: 'solid'
                    }}
                  >
                    {postalSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={async (e) => {
                          e.preventDefault();
                          setPostalCode(suggestion.postal_code);
                          const matches = await lookupPostalCode(suggestion.postal_code);
                          if (matches.length === 1) {
                            setLocationData(matches[0]);
                            setSelectedCity(matches[0].city);
                            setPostalSuggestions([]);
                            setCityOptions([]);
                          } else if (matches.length > 1) {
                            setCityOptions(matches);
                            setPostalSuggestions([]);
                            setSelectedCity("");
                          }
                        }}
                        className="w-full px-4 py-2 text-left transition-colors cursor-pointer"
                        style={{ 
                          color: activeTheme.text.primary,
                          backgroundColor: activeTheme.bg.card
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = activeTheme.bg.hover}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = activeTheme.bg.card}
                      >
                        {suggestion.postal_code} - {suggestion.city}, {suggestion.province}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {isSignUp && !isForgotEmail && cityOptions.length > 1 && !locationData && (
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                  Select City
                </label>
                <select
                  value={selectedCity}
                  onChange={(e) => {
                    const city = e.target.value;
                    setSelectedCity(city);
                    const match = cityOptions.find(s => s.city === city);
                    if (match) {
                      setLocationData(match);
                      setCityOptions([]);
                    }
                  }}
                  className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none"
                  style={{ 
                    backgroundColor: activeTheme.bg.secondary,
                    borderColor: activeTheme.border.default,
                    color: activeTheme.text.primary,
                    borderWidth: '1px',
                    borderStyle: 'solid'
                  }}
                  required
                >
                  <option value="">Choose city...</option>
                  {cityOptions.map((s, idx) => (
                    <option key={idx} value={s.city}>
                      {s.city}, {s.province}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isSignUp && !isForgotEmail && locationData && (
              <div 
                className="rounded-xl p-4"
                style={{ 
                  backgroundColor: activeTheme.bg.secondary,
                  borderColor: activeTheme.border.default,
                  borderWidth: '1px',
                  borderStyle: 'solid'
                }}
              >
                <p className="text-sm" style={{ color: activeTheme.text.secondary }}>
                  <span className="font-medium" style={{ color: activeTheme.text.primary }}>{locationData.city}</span>, {locationData.province}, {locationData.country}
                </p>
              </div>
            )}

            {!isForgotEmail && (
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                  <Lock className="w-4 h-4" style={{ color: activeTheme.icon.secondary }} />
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none transition-all duration-200 focus:scale-[1.02]"
                  style={{ 
                    backgroundColor: activeTheme.bg.secondary,
                    borderColor: activeTheme.border.default,
                    color: activeTheme.text.primary,
                    borderWidth: '1px',
                    borderStyle: 'solid'
                  }}
                  required
                />
              </div>
            )}

            {isSignUp && !isForgotEmail && (
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: activeTheme.text.primary }}>
                  <Lock className="w-4 h-4" style={{ color: activeTheme.icon.secondary }} />
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl outline-none focus:outline-none transition-all duration-200 focus:scale-[1.02]"
                  style={{ 
                    backgroundColor: activeTheme.bg.secondary,
                    borderColor: activeTheme.border.default,
                    color: activeTheme.text.primary,
                    borderWidth: '1px',
                    borderStyle: 'solid'
                  }}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-medium hover:opacity-90 hover:scale-[1.02] active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:hover:scale-100"
              style={{ 
                backgroundColor: activeTheme.badge.bg,
                color: activeTheme.badge.text
              }}
            >
              {loading ? "Please wait..." : isForgotEmail ? "Send Reset Link" : isSignUp ? "Sign Up" : "Sign In"}
            </button>
          </form>

          <div className="mt-6 text-center space-y-2">
            {!isForgotEmail && (
              <button
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError("");
                }}
                className="text-sm transition-all duration-200 hover:scale-105 block w-full hover:underline"
                style={{ color: activeTheme.text.accent }}
              >
                {isSignUp
                  ? "Already have an account? Sign in"
                  : "Don't have an account? Sign up"}
              </button>
            )}
            
            {!isSignUp && (
              <button
                onClick={() => {
                  setIsForgotEmail(!isForgotEmail);
                  setError("");
                  setSuccessMessage("");
                }}
                className="text-sm transition-all duration-200 hover:scale-105 block w-full hover:underline"
                style={{ color: activeTheme.text.secondary }}
                onMouseEnter={(e) => e.currentTarget.style.color = activeTheme.text.accent}
                onMouseLeave={(e) => e.currentTarget.style.color = activeTheme.text.secondary}
              >
                {isForgotEmail ? "Back to sign in" : "Forgot your password?"}
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

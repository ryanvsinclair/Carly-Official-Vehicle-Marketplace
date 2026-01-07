"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Calendar, Check, Circle, Car, Clock, MapPin } from "lucide-react";
import { useTheme } from "next-themes";
import { themes } from "@/lib/themes";
import { Footer } from "@/components/footer";

type AppointmentStep = {
  id: string;
  appointment_id: string;
  step: string;
  consumer_confirmed_at: string | null;
  dealer_confirmed_at: string | null;
  completed_at: string | null;
};

type Appointment = {
  id: string;
  consumer_profile_id: string;
  dealer_profile_id: string;
  listing_id: string | null;
  current_step: string;
  status: string;
  created_at: string;
  listing?: {
    make: string;
    model: string;
    year: number;
    price: number;
  };
  dealer?: {
    name: string;
  };
  steps: AppointmentStep[];
};

const STEP_ORDER = ['booked', 'test_drive', 'numbers', 'finance', 'buy', 'delivery'];
const STEP_LABELS = {
  booked: 'Appointment Booked',
  test_drive: 'Test Drive',
  numbers: 'Numbers Discussion',
  finance: 'Financing',
  buy: 'Purchase Agreement',
  delivery: 'Vehicle Delivery'
};

export default function AppointmentsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isDealer, setIsDealer] = useState(false);

  useEffect(() => {
    setMounted(true);
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/");
      return;
    }
    
    setUser(user);
    
    const { data: dealerData } = await supabase
      .from('dealers')
      .select('id')
      .eq('inbox_profile_id', user.id)
      .single();
    
    setIsDealer(!!dealerData);
    
    await loadAppointments(user.id);
    setLoading(false);
  };

  const loadAppointments = async (userId: string) => {
    const { data: appointmentsData, error } = await supabase
      .from('appointments')
      .select(`
        *,
        listing:listings(make, model, year, price),
        dealer:dealers(name)
      `)
      .or(`consumer_profile_id.eq.${userId},dealer_profile_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading appointments:', error);
      return;
    }

    if (!appointmentsData) return;

    const appointmentsWithSteps = await Promise.all(
      appointmentsData.map(async (apt) => {
        const { data: steps } = await supabase
          .from('appointment_steps')
          .select('*')
          .eq('appointment_id', apt.id);

        const orderedSteps = STEP_ORDER.map(stepName => 
          steps?.find(s => s.step === stepName)
        ).filter(Boolean) as AppointmentStep[];

        return {
          ...apt,
          steps: orderedSteps
        };
      })
    );

    setAppointments(appointmentsWithSteps);
  };

  const handleConfirmStep = async (appointmentId: string, stepId: string, role: 'consumer' | 'dealer') => {
    const field = role === 'consumer' ? 'consumer_confirmed_at' : 'dealer_confirmed_at';
    
    const { error } = await supabase
      .from('appointment_steps')
      .update({ [field]: new Date().toISOString() })
      .eq('id', stepId);

    if (error) {
      console.error('Error confirming step:', error);
      alert('Failed to confirm step');
      return;
    }

    await loadAppointments(user.id);
  };

  if (loading || !mounted) {
    return null;
  }

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ backgroundColor: currentTheme.bg.primary }}>
      
      <Navigation />
      
      <main className="relative pt-24 px-6 pb-8">
        <div className="max-w-7xl mx-auto">
          
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2" style={{ color: currentTheme.text.primary }}>
              My Appointments
            </h1>
            <p style={{ color: currentTheme.text.secondary }}>
              Track your vehicle test drives and purchase progress
            </p>
          </div>

          {appointments.length === 0 ? (
            <div 
              className="flex flex-col items-center justify-center py-20 rounded-3xl backdrop-blur-2xl transition-all duration-300 border"
              style={{
                backgroundColor: currentTheme.bg.card,
                borderColor: currentTheme.border.default,
              }}
            >
              <Calendar className="w-16 h-16 mb-4" style={{ color: currentTheme.icon.secondary }} />
              <h3 className="text-xl font-semibold mb-2" style={{ color: currentTheme.text.primary }}>
                No Appointments Scheduled
              </h3>
              <p style={{ color: currentTheme.text.secondary }}>
                Schedule your first appointment with a dealer from a vehicle listing
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {appointments.map((appointment) => {
                const userRole = appointment.consumer_profile_id === user.id ? 'consumer' : 'dealer';
                
                return (
                  <div
                    key={appointment.id}
                    className="backdrop-blur-2xl rounded-3xl overflow-hidden transition-all duration-300 border"
                    style={{
                      backgroundColor: currentTheme.bg.card,
                      borderColor: currentTheme.border.default,
                    }}
                  >
                    {/* Header */}
                    <div className="p-6 border-b" style={{ borderColor: currentTheme.border.default }}>
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div 
                            className="w-16 h-16 rounded-2xl flex items-center justify-center"
                            style={{
                              backgroundColor: theme === 'dark' ? 'rgba(220, 38, 38, 0.2)' : currentTheme.badge.inactive,
                              color: currentTheme.icon.primary,
                            }}
                          >
                            <Car className="w-8 h-8" />
                          </div>
                          
                          <div>
                            {appointment.listing && (
                              <h3 className="text-xl font-bold mb-1" style={{ color: currentTheme.text.primary }}>
                                {appointment.listing.year} {appointment.listing.make} {appointment.listing.model}
                              </h3>
                            )}
                            {appointment.dealer && (
                              <p className="flex items-center gap-2 text-sm" style={{ color: currentTheme.text.secondary }}>
                                <MapPin className="w-4 h-4" />
                                {appointment.dealer.name}
                              </p>
                            )}
                            {appointment.listing?.price && (
                              <p className="text-sm mt-1 font-semibold" style={{ color: currentTheme.text.brand }}>
                                ${appointment.listing.price.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div 
                          className="px-4 py-2 rounded-full text-sm font-medium border"
                          style={{
                            backgroundColor: appointment.status === 'completed' 
                              ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.2)' : '#dcfce7')
                              : theme === 'dark' ? 'rgba(220, 38, 38, 0.2)' : currentTheme.badge.inactive,
                            color: appointment.status === 'completed'
                              ? (theme === 'dark' ? '#4ade80' : '#15803d')
                              : currentTheme.text.brand,
                            borderColor: appointment.status === 'completed'
                              ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.3)' : '#86efac')
                              : currentTheme.border.accent,
                          }}
                        >
                          {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                        </div>
                      </div>
                    </div>

                    {/* Progress Steps */}
                    <div className="p-6">
                      <div className="space-y-4">
                        {appointment.steps.map((step, index) => {
                          const isCurrent = step.step === appointment.current_step;
                          const isCompleted = !!step.completed_at;
                          const isPast = STEP_ORDER.indexOf(step.step) < STEP_ORDER.indexOf(appointment.current_step);
                          const isFuture = STEP_ORDER.indexOf(step.step) > STEP_ORDER.indexOf(appointment.current_step);
                          
                          const userConfirmed = userRole === 'consumer' 
                            ? !!step.consumer_confirmed_at 
                            : !!step.dealer_confirmed_at;
                          
                          const otherConfirmed = userRole === 'consumer'
                            ? !!step.dealer_confirmed_at
                            : !!step.consumer_confirmed_at;

                          return (
                            <div
                              key={step.id}
                              className="relative flex items-start gap-4 p-4 rounded-2xl transition-all duration-300 border"
                              style={{
                                backgroundColor: isCurrent ? currentTheme.bg.hover : 'transparent',
                                borderColor: isCurrent ? currentTheme.border.accent : currentTheme.border.default,
                              }}
                            >
                              {/* Step Indicator */}
                              <div 
                                className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all border-2"
                                style={{
                                  backgroundColor: isCompleted || isPast
                                    ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.2)' : '#dcfce7')
                                    : isCurrent
                                      ? (theme === 'dark' ? 'rgba(220, 38, 38, 0.2)' : currentTheme.badge.inactive)
                                      : currentTheme.bg.secondary,
                                  borderColor: isCompleted || isPast
                                    ? (theme === 'dark' ? '#22c55e' : '#22c55e')
                                    : isCurrent
                                      ? currentTheme.icon.primary
                                      : currentTheme.border.default,
                                }}
                              >
                                {isCompleted || isPast ? (
                                  <Check className="w-6 h-6" style={{ color: theme === 'dark' ? '#4ade80' : '#15803d' }} />
                                ) : isCurrent ? (
                                  <Clock className="w-6 h-6" style={{ color: currentTheme.icon.primary }} />
                                ) : (
                                  <Circle className="w-6 h-6" style={{ color: currentTheme.text.muted }} />
                                )}
                              </div>

                              {/* Connector Line */}
                              {index < appointment.steps.length - 1 && (
                                <div 
                                  className="absolute left-[30px] top-[60px] w-0.5 h-8"
                                  style={{
                                    backgroundColor: isPast || isCompleted
                                      ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.3)' : '#86efac')
                                      : currentTheme.border.default,
                                  }}
                                />
                              )}

                              {/* Step Content */}
                              <div className="flex-1">
                                <h4 className="font-semibold mb-1" style={{ color: currentTheme.text.primary }}>
                                  {STEP_LABELS[step.step as keyof typeof STEP_LABELS]}
                                </h4>
                                
                                {isCurrent && !isCompleted && (
                                  <div className="space-y-2">
                                    {userConfirmed && otherConfirmed ? (
                                      <p className="text-sm" style={{ color: theme === 'dark' ? '#4ade80' : '#15803d' }}>
                                        ✓ Both parties confirmed - Moving to next step
                                      </p>
                                    ) : userConfirmed ? (
                                      <p className="text-sm" style={{ color: currentTheme.text.brand }}>
                                        ✓ You confirmed - Waiting for {userRole === 'consumer' ? 'dealer' : 'consumer'}
                                      </p>
                                    ) : otherConfirmed ? (
                                      <p className="text-sm" style={{ color: theme === 'dark' ? '#facc15' : '#ca8a04' }}>
                                        {userRole === 'consumer' ? 'Dealer' : 'Consumer'} confirmed - Please confirm to proceed
                                      </p>
                                    ) : (
                                      <p className="text-sm" style={{ color: currentTheme.text.secondary }}>
                                        Awaiting confirmation from both parties
                                      </p>
                                    )}

                                    {!userConfirmed && appointment.status === 'active' && (
                                      <button
                                        onClick={() => handleConfirmStep(appointment.id, step.id, userRole)}
                                        className="px-6 py-2 rounded-xl text-sm font-medium transition-all hover:-translate-y-0.5"
                                        style={{
                                          backgroundColor: currentTheme.badge.bg,
                                          color: currentTheme.badge.text,
                                        }}
                                      >
                                        Confirm Step
                                      </button>
                                    )}
                                  </div>
                                )}
                                
                                {(isPast || isCompleted) && (
                                  <p className="text-sm" style={{ color: theme === 'dark' ? '#4ade80' : '#15803d' }}>
                                    Completed
                                  </p>
                                )}
                                
                                {isFuture && (
                                  <p className="text-sm" style={{ color: currentTheme.text.muted }}>
                                    Pending
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>
      
      <Footer />
    </div>
  );
}

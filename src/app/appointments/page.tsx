"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Calendar, Check, Circle, Car, Clock, MapPin } from "lucide-react";
import { useTheme } from "next-themes";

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
        dealer:dealers!appointments_dealer_id_fkey(name)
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

  return (
    <div className={`min-h-screen relative overflow-hidden ${theme === 'dark' ? 'bg-[#0A0A0A]' : 'bg-gradient-to-br from-stone-50 via-red-50/30 to-yellow-50/40'}`}>
      {/* Background */}
      {theme === 'dark' ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-red-950/40 via-[#0A0A0A] to-yellow-950/30" />
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-transparent rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-transparent rounded-full blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' /%3E%3C/filter%3E%3Crect width=\'100\' height=\'100\' filter=\'url(%23noise)\' /%3E%3C/svg%3E")',
          }} />
        </>
      ) : (
        <>
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-transparent rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-yellow-400/5 rounded-full blur-[100px]" />
        </>
      )}
      
      <Navigation />
      
      <main className="relative pt-24 px-6 pb-8">
        <div className="max-w-7xl mx-auto">
          
          {/* Header */}
          <div className="mb-8">
            <h1 className={`text-4xl font-bold bg-gradient-to-r ${
              theme === 'dark' 
                ? 'from-red-400 via-yellow-400 to-red-500' 
                : 'from-red-600 via-yellow-600 to-red-700'
            } bg-clip-text text-transparent mb-2`}>
              My Appointments
            </h1>
            <p className={theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}>
              Track your vehicle test drives and purchase progress
            </p>
          </div>

          {appointments.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-20 rounded-3xl backdrop-blur-2xl transition-all duration-300 ${
              theme === 'dark' 
                ? 'bg-red-950/40 border border-red-500/10' 
                : 'bg-white/60 border border-red-200/50 shadow-[0_8px_32px_rgba(59,130,246,0.08)]'
            }`}>
              <Calendar className={`w-16 h-16 mb-4 ${theme === 'dark' ? 'text-zinc-500' : 'text-slate-400'}`} />
              <h3 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                No Appointments Scheduled
              </h3>
              <p className={theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}>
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
                    className={`backdrop-blur-2xl rounded-3xl overflow-hidden transition-all duration-300 ${
                      theme === 'dark'
                        ? 'bg-gradient-to-b from-red-950/60 to-zinc-900/60 border border-red-500/10 shadow-[0_0_80px_rgba(59,130,246,0.2)]'
                        : 'bg-white/70 border border-red-200/50 shadow-[0_8px_32px_rgba(59,130,246,0.08)] hover:shadow-[0_12px_48px_rgba(59,130,246,0.12)]'
                    }`}
                  >
                    {/* Header */}
                    <div className={`p-6 ${theme === 'dark' ? 'border-b border-white/5' : 'border-b border-red-100/50'}`}>
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                            theme === 'dark' 
                              ? 'bg-red-600/20 text-red-400' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            <Car className="w-8 h-8" />
                          </div>
                          
                          <div>
                            {appointment.listing && (
                              <h3 className={`text-xl font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                                {appointment.listing.year} {appointment.listing.make} {appointment.listing.model}
                              </h3>
                            )}
                            {appointment.dealer && (
                              <p className={`flex items-center gap-2 text-sm ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}`}>
                                <MapPin className="w-4 h-4" />
                                {appointment.dealer.name}
                              </p>
                            )}
                            {appointment.listing?.price && (
                              <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'} font-semibold`}>
                                ${appointment.listing.price.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className={`px-4 py-2 rounded-full text-sm font-medium ${
                          appointment.status === 'completed' 
                            ? theme === 'dark' 
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                              : 'bg-green-100 text-green-700 border border-green-200'
                            : appointment.status === 'cancelled'
                            ? theme === 'dark'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-red-100 text-red-700 border border-red-200'
                            : theme === 'dark'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-red-100 text-red-700 border border-red-200'
                        }`}>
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
                              className={`relative flex items-start gap-4 p-4 rounded-2xl transition-all duration-300 ${
                                isCurrent
                                  ? theme === 'dark'
                                    ? 'bg-gradient-to-r from-red-600/20 to-yellow-600/20 border border-red-500/40 shadow-[0_0_30px_rgba(59,130,246,0.15)]'
                                    : 'bg-gradient-to-r from-red-100/60 to-yellow-100/60 border border-red-300/60 shadow-lg'
                                  : theme === 'dark'
                                    ? 'border border-white/5'
                                    : 'border border-red-100/50'
                              }`}
                            >
                              {/* Step Indicator */}
                              <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                                isCompleted || isPast
                                  ? theme === 'dark'
                                    ? 'bg-green-500/20 border-2 border-green-500'
                                    : 'bg-green-100 border-2 border-green-500'
                                  : isCurrent
                                    ? theme === 'dark'
                                      ? 'bg-red-500/20 border-2 border-red-500'
                                      : 'bg-red-100 border-2 border-red-500'
                                    : theme === 'dark'
                                      ? 'bg-zinc-800/50 border-2 border-zinc-700'
                                      : 'bg-slate-100 border-2 border-slate-300'
                              }`}>
                                {isCompleted || isPast ? (
                                  <Check className={`w-6 h-6 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                                ) : isCurrent ? (
                                  <Clock className={`w-6 h-6 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`} />
                                ) : (
                                  <Circle className={`w-6 h-6 ${theme === 'dark' ? 'text-zinc-600' : 'text-slate-400'}`} />
                                )}
                              </div>

                              {/* Connector Line */}
                              {index < appointment.steps.length - 1 && (
                                <div className={`absolute left-[30px] top-[60px] w-0.5 h-8 ${
                                  isPast || isCompleted
                                    ? theme === 'dark' ? 'bg-green-500/30' : 'bg-green-300'
                                    : theme === 'dark' ? 'bg-zinc-700' : 'bg-slate-200'
                                }`} />
                              )}

                              {/* Step Content */}
                              <div className="flex-1">
                                <h4 className={`font-semibold mb-1 ${
                                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                                }`}>
                                  {STEP_LABELS[step.step as keyof typeof STEP_LABELS]}
                                </h4>
                                
                                {isCurrent && !isCompleted && (
                                  <div className="space-y-2">
                                    {userConfirmed && otherConfirmed ? (
                                      <p className={`text-sm ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                                        ✓ Both parties confirmed - Moving to next step
                                      </p>
                                    ) : userConfirmed ? (
                                      <p className={`text-sm ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>
                                        ✓ You confirmed - Waiting for {userRole === 'consumer' ? 'dealer' : 'consumer'}
                                      </p>
                                    ) : otherConfirmed ? (
                                      <p className={`text-sm ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`}>
                                        {userRole === 'consumer' ? 'Dealer' : 'Consumer'} confirmed - Please confirm to proceed
                                      </p>
                                    ) : (
                                      <p className={`text-sm ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-600'}`}>
                                        Awaiting confirmation from both parties
                                      </p>
                                    )}

                                    {!userConfirmed && appointment.status === 'active' && (
                                      <button
                                        onClick={() => handleConfirmStep(appointment.id, step.id, userRole)}
                                        className={`px-6 py-2 rounded-xl text-sm font-medium transition-all ${
                                          theme === 'dark'
                                            ? 'bg-gradient-to-r from-red-600 to-yellow-600 hover:from-red-500 hover:to-yellow-500 text-white shadow-[0_4px_16px_rgba(59,130,246,0.3)]'
                                            : 'bg-gradient-to-r from-red-500 to-yellow-500 hover:from-red-600 hover:to-yellow-600 text-white shadow-[0_2px_12px_rgba(59,130,246,0.2)] hover:shadow-[0_4px_16px_rgba(59,130,246,0.3)] hover:-translate-y-0.5'
                                        }`}
                                      >
                                        Confirm Step
                                      </button>
                                    )}
                                  </div>
                                )}
                                
                                {(isPast || isCompleted) && (
                                  <p className={`text-sm ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                                    Completed
                                  </p>
                                )}
                                
                                {isFuture && (
                                  <p className={`text-sm ${theme === 'dark' ? 'text-zinc-500' : 'text-slate-500'}`}>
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
    </div>
  );
}

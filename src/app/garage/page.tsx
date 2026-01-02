"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { VehicleCard } from "@/components/vehicle-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Clock } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const savedVehicles: any[] = [];

const appointments: any[] = [];

export default function GaragePage() {
  const { theme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1 mt-24 px-8 pb-20">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-bold mb-8 gradient-text">My Garage</h1>

          <Tabs defaultValue="saved" className="w-full">
            <TabsList className="mb-8">
              <TabsTrigger value="saved" className="px-8 py-3">
                Saved Vehicles
              </TabsTrigger>
              <TabsTrigger value="appointments" className="px-8 py-3">
                Appointments
              </TabsTrigger>
              <TabsTrigger value="listings" className="px-8 py-3">
                My Listings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="saved">
              {savedVehicles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                  {savedVehicles.map((vehicle, index) => (
                    <VehicleCard key={vehicle.id} vehicle={{ ...vehicle, saved: true }} index={index} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <p className="text-xl text-muted-foreground">No saved vehicles yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Start exploring and save your favorite vehicles
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="appointments">
              {appointments.length > 0 ? (
                <div className="space-y-4">
                  {appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className={cn(
                        "rounded-2xl p-6 border border-border/50",
                        theme === "dark" ? "bg-card" : "bg-white"
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold mb-2">{appt.vehicle}</h3>
                          
                          <div className="space-y-2 text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              <span>{appt.date}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              <span>{appt.time}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span>📍</span>
                              <span>{appt.location}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-4">
                          <span
                            className={cn(
                              "px-4 py-2 rounded-full text-sm font-medium",
                              appt.status === "confirmed"
                                ? "bg-green-500/20 text-green-500"
                                : "bg-yellow-500/20 text-yellow-500"
                            )}
                          >
                            {appt.status === "confirmed" ? "Confirmed" : "Pending"}
                          </span>

                          <div className="flex gap-2">
                            <button className="px-4 py-2 rounded-lg border border-border hover:bg-secondary/50 transition-colors text-sm">
                              Reschedule
                            </button>
                            <button className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 transition-opacity text-sm">
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <p className="text-xl text-muted-foreground">No upcoming appointments</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Schedule a test drive to get started
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="listings">
              <div className="text-center py-20">
                <p className="text-xl text-muted-foreground">No active listings</p>
                <p className="text-sm text-muted-foreground mt-2">
                  List your vehicle to reach premium buyers
                </p>
                <button className="mt-6 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity">
                  Create Listing
                </button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
}

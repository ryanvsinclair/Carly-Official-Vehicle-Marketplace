"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StandardSelect } from "@/components/ui/standard-select";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface VinDecoderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVehicleSaved?: () => void;
}

interface VehicleData {
  [key: string]: string;
}

interface EditableFields {
  title: string;
  trim: string;
  transmission: 'automatic' | 'manual' | 'cvt' | '';
  transmissionDescription: string;
  drivetrain: 'fwd' | 'rwd' | 'awd' | '4wd' | '';
  drivetrainDescription: string;
  fuelType: 'gas' | 'electric' | 'hybrid';
  color: string;
  bodyType: string;
  transmissionLocked: boolean;
  drivetrainLocked: boolean;
}

export function VinDecoderModal({ open, onOpenChange, onVehicleSaved }: VinDecoderModalProps) {
  const [vin, setVin] = useState("");
  const [hasInteracted, setHasInteracted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [vehicleData, setVehicleData] = useState<VehicleData | null>(null);
  const [mileage, setMileage] = useState("");
  const [error, setError] = useState("");
  const [editableFields, setEditableFields] = useState<EditableFields>({
    title: "",
    trim: "",
    transmission: "",
    transmissionDescription: "",
    drivetrain: "",
    drivetrainDescription: "",
    fuelType: "gas",
    color: "black",
    bodyType: "",
    transmissionLocked: false,
    drivetrainLocked: false
  });

  const normalizeTransmission = (fullDescription: string): 'automatic' | 'manual' | 'cvt' | '' => {
    if (!fullDescription || fullDescription.trim() === '') {
      return '';
    }
    
    const normalized = fullDescription.toLowerCase().trim();
    
    if (normalized === 'unknown' || normalized === 'not available' || normalized === 'n/a') {
      return '';
    }
    
    if (normalized.includes('cvt') || normalized.includes('continuously variable')) {
      return 'cvt';
    }
    
    if (normalized.includes('manual') || normalized.includes('m/t') || normalized.includes(' mt')) {
      return 'manual';
    }
    
    if (normalized.includes('automatic') || normalized.includes('a/t') || 
        normalized.includes('auto') || /\d-speed/.test(normalized) || normalized.includes(' at')) {
      return 'automatic';
    }
    
    return '';
  };

  const normalizeDrivetrain = (fullDescription: string): 'fwd' | 'rwd' | 'awd' | '4wd' | '' => {
    if (!fullDescription || fullDescription.trim() === '') {
      return '';
    }
    
    const normalized = fullDescription.toLowerCase().trim();
    
    if (normalized === 'unknown' || normalized === 'not available' || normalized === 'n/a') {
      return '';
    }
    
    if (normalized.includes('4wd') || normalized.includes('4-wheel') || 
        normalized.includes('4x4') || normalized.includes('4 wheel')) {
      return '4wd';
    }
    
    if (normalized.includes('awd') || normalized.includes('all-wheel') || 
        normalized.includes('all wheel')) {
      return 'awd';
    }
    
    if (normalized.includes('fwd') || normalized.includes('front-wheel') || 
        normalized.includes('front wheel')) {
      return 'fwd';
    }
    
    if (normalized.includes('rwd') || normalized.includes('rear-wheel') || 
        normalized.includes('rear wheel')) {
      return 'rwd';
    }
    
    return '';
  };

  const decodeVin = async () => {
    if (!vin || vin.length !== 17) {
      setError("Please enter a valid 17-character VIN");
      return;
    }

    setLoading(true);
    setError("");
    setVehicleData(null);

    try {
      const response = await fetch(
        `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/${vin}?format=json`
      );
      const data = await response.json();

      if (data.Results) {
        const importantFields = [
          "Make",
          "Model",
          "Model Year",
          "Trim",
          "Transmission Style",
          "Drive Type",
          "Body Class"
        ];
        
        const decoded: VehicleData = {};
        data.Results.forEach((item: any) => {
          if (importantFields.includes(item.Variable) && item.Value && item.Value !== "Not Applicable" && item.Value !== "") {
            decoded[item.Variable] = item.Value;
          }
        });
        setVehicleData(decoded);
        
        const year = decoded["Model Year"] || "";
        const make = decoded["Make"] || "";
        const model = decoded["Model"] || "";
        const trim = decoded["Trim"] || "";
        const title = `${year} ${make} ${model} ${trim}`.trim() || "";
        
        const decodedTransmissionFull = decoded["Transmission Style"] || "";
        const normalizedTransmission = normalizeTransmission(decodedTransmissionFull);
        
        const decodedDrivetrainFull = decoded["Drive Type"] || "";
        const normalizedDrivetrain = normalizeDrivetrain(decodedDrivetrainFull);
        
        const bodyType = decoded["Body Class"] || "";
        
        setEditableFields({
          title: title,
          trim: trim,
          transmission: normalizedTransmission,
          transmissionDescription: decodedTransmissionFull,
          drivetrain: normalizedDrivetrain,
          drivetrainDescription: decodedDrivetrainFull,
          bodyType: bodyType,
          transmissionLocked: normalizedTransmission !== '',
          drivetrainLocked: normalizedDrivetrain !== ''
        });
      }
    } catch (err) {
      setError("Failed to decode VIN. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setVin("");
    setVehicleData(null);
    setMileage("");
    setError("");
    setEditableFields({
      title: "",
      trim: "",
      transmission: "",
      transmissionDescription: "",
      drivetrain: "",
      drivetrainDescription: "",
      color: "black",
      bodyType: "",
      transmissionLocked: false,
      drivetrainLocked: false
    });
    onOpenChange(false);
  };

  const handleSave = async () => {
    // Validate all mandatory fields
    if (!mileage) {
      setError("Please enter kilometers to save");
      return;
    }
    
    if (parseInt(mileage) < 0) {
      setError("Kilometers cannot be negative");
      return;
    }
    
    if (!editableFields.title) {
      setError("Title is required");
      return;
    }
    
    if (!editableFields.trim) {
      setError("Trim is required");
      return;
    }
    
    if (!editableFields.transmission) {
      setError("Transmission is required");
      return;
    }
    
    if (!editableFields.drivetrain) {
      setError("Drivetrain is required");
      return;
    }
    
    if (!editableFields.color) {
      setError("Color is required");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to save vehicles");
        setSaving(false);
        return;
      }

      // Get user's profile location data
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("postal_code, city, province, country, latitude, longitude")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        setError("Unable to retrieve your location. Please update your profile.");
        setSaving(false);
        return;
      }

      const year = vehicleData?.["Model Year"] || "";
      const make = vehicleData?.["Make"] || "";
      const model = vehicleData?.["Model"] || "";

      // Fuel type is set from user selection or defaults to 'gas'
      // VIN decoding does not provide fuel information
      // Only canonical values allowed: 'gas', 'electric', 'hybrid'
      const { error: insertError } = await supabase
        .from("listings")
        .insert({
          user_id: user.id,
          vin: vin,
          status: "staged",
          condition: "used",
          title: editableFields.title,
          year: year || null,
          make: make || null,
          model: model || null,
          trim: editableFields.trim,
          transmission: editableFields.transmission,
          transmission_description: editableFields.transmissionDescription || null,
          drivetrain: editableFields.drivetrain,
          drivetrain_description: editableFields.drivetrainDescription || null,
          fuel_type: editableFields.fuelType,
          color: editableFields.color,
          body_type: editableFields.bodyType || null,
          mileage: parseInt(mileage),
          price: 0,
          postal_code: profile.postal_code,
          city: profile.city,
          province: profile.province,
          country: profile.country,
          latitude: profile.latitude,
          longitude: profile.longitude
        });

      if (insertError) {
        console.error("Insert error:", insertError);
        if (insertError.code === "23505") {
          setError("This VIN has already been uploaded");
        } else {
          setError(`Failed to save vehicle: ${insertError.message}`);
        }
        setSaving(false);
        return;
      }

      if (onVehicleSaved) {
        onVehicleSaved();
      }
      
      handleClose();
    } catch (err) {
      console.error("Save vehicle error:", err);
      setError(`Failed to save vehicle: ${err instanceof Error ? err.message : "Unknown error"}`);
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto backdrop-blur-2xl bg-white/70 dark:bg-zinc-900/90 border-white/20 dark:border-white/10">
          <div className="flex items-center gap-3">
            <input
              type="text"
              className="flex-1 px-4 py-3 rounded-lg transition-all duration-150"
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: 'white',
                fontSize: '0.95rem',
                outline: 'none'
              }}
              value={hasInteracted ? vin : "Enter your VIN here"}
              onFocus={() => {
                if (!hasInteracted) {
                  setHasInteracted(true);
                  setVin("");
                }
              }}
              onChange={(e) => setVin(e.target.value.toUpperCase())}
              maxLength={17}
              onKeyDown={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.28)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
              }}
            />
            <button
              onClick={decodeVin}
              disabled={loading || vin.length !== 17}
              className="px-6 py-3 rounded-full font-medium text-white transition-all duration-150"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 10px 28px rgba(0, 0, 0, 0.45)',
                opacity: (loading || vin.length !== 17) ? 0.5 : 1,
                cursor: (loading || vin.length !== 17) ? 'not-allowed' : 'pointer'
              }}
              onMouseEnter={(e) => {
                if (!loading && vin.length === 17) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              onMouseDown={(e) => {
                if (!loading && vin.length === 17) {
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
              onMouseUp={(e) => {
                if (!loading && vin.length === 17) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
            >
              {loading ? "Decoding..." : "Decode VIN"}
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {vehicleData && (
            <Card className="p-6 backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10">
              <h3 className="text-xl font-semibold mb-4 bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Decoded Vehicle Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {Object.entries(vehicleData).map(([key, value]) => (
                  <div
                    key={key}
                    className="p-3 rounded-lg bg-white/40 dark:bg-zinc-900/40 border border-white/20 dark:border-white/5"
                  >
                    <div className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1">
                      {key}
                    </div>
                    <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="space-y-4 border-t border-white/20 dark:border-white/10 pt-6">
                <h4 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
                  Required Fields
                </h4>
                
                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Title (Required) *
                  </label>
                  <Input
                    placeholder="Enter vehicle title"
                    value={editableFields.title}
                    onChange={(e) => setEditableFields(prev => ({ ...prev, title: e.target.value }))}
                    className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
                  />
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Trim (Required) *
                  </label>
                  <Input
                    placeholder="Enter trim level"
                    value={editableFields.trim}
                    onChange={(e) => setEditableFields(prev => ({ ...prev, trim: e.target.value }))}
                    className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
                  />
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    VIN *
                  </label>
                  <Input
                    value={vin}
                    disabled
                    className="backdrop-blur-xl bg-white/40 dark:bg-zinc-800/40 border-white/20 dark:border-white/5 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Kilometers (Required) *
                  </label>
                  <Input
                    type="number"
                    placeholder="Enter kilometers"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
                  />
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Transmission (Required) *
                  </label>
                  {editableFields.transmissionLocked ? (
                    <div>
                      <Input
                        value={editableFields.transmission.charAt(0).toUpperCase() + editableFields.transmission.slice(1)}
                        disabled
                        className="backdrop-blur-xl bg-white/40 dark:bg-zinc-800/40 border-white/20 dark:border-white/5 cursor-not-allowed"
                      />
                      {editableFields.transmissionDescription && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                          {editableFields.transmissionDescription}
                        </p>
                      )}
                    </div>
                  ) : (
                    <StandardSelect
                      value={editableFields.transmission}
                      onValueChange={(value) => setEditableFields(prev => ({ 
                        ...prev, 
                        transmission: value as 'automatic' | 'manual' | 'cvt',
                        transmissionDescription: ''
                      }))}
                      placeholder="Select transmission type"
                      options={[
                        { value: "automatic", label: "Automatic" },
                        { value: "manual", label: "Manual" },
                        { value: "cvt", label: "CVT" }
                      ]}
                    />
                  )}
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Drivetrain (Required) *
                  </label>
                  {editableFields.drivetrainLocked ? (
                    <div>
                      <Input
                        value={editableFields.drivetrain.toUpperCase()}
                        disabled
                        className="backdrop-blur-xl bg-white/40 dark:bg-zinc-800/40 border-white/20 dark:border-white/5 cursor-not-allowed"
                      />
                      {editableFields.drivetrainDescription && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                          {editableFields.drivetrainDescription}
                        </p>
                      )}
                    </div>
                  ) : (
                    <StandardSelect
                      value={editableFields.drivetrain}
                      onValueChange={(value) => setEditableFields(prev => ({ 
                        ...prev, 
                        drivetrain: value as 'fwd' | 'rwd' | 'awd' | '4wd',
                        drivetrainDescription: ''
                      }))}
                      placeholder="Select drivetrain type"
                      options={[
                        { value: "fwd", label: "Front-Wheel Drive" },
                        { value: "rwd", label: "Rear-Wheel Drive" },
                        { value: "awd", label: "All-Wheel Drive" },
                        { value: "4wd", label: "Four-Wheel Drive" }
                      ]}
                    />
                  )}
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Fuel Type (Required) *
                  </label>
                  <StandardSelect
                    value={editableFields.fuelType}
                    onValueChange={(value) => setEditableFields(prev => ({ 
                      ...prev, 
                      fuelType: value as 'gas' | 'electric' | 'hybrid'
                    }))}
                    placeholder="Select fuel type"
                    options={[
                      { value: "gas", label: "Gas" },
                      { value: "electric", label: "Electric" },
                      { value: "hybrid", label: "Hybrid" }
                    ]}
                  />
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Color (Required) *
                  </label>
                  <div className="space-y-3">
                    <StandardSelect
                      value={["black", "white", "silver", "gray", "red", "blue", "green", "yellow", "orange", "brown", "beige", "gold", "purple"].includes(editableFields.color) ? editableFields.color : "custom"}
                      onValueChange={(value) => {
                        if (value !== "custom") {
                          setEditableFields(prev => ({ ...prev, color: value }));
                        }
                      }}
                      placeholder="Select a standard color"
                      options={[
                        { value: "black", label: "Black" },
                        { value: "white", label: "White" },
                        { value: "silver", label: "Silver" },
                        { value: "gray", label: "Gray" },
                        { value: "red", label: "Red" },
                        { value: "blue", label: "Blue" },
                        { value: "green", label: "Green" },
                        { value: "yellow", label: "Yellow" },
                        { value: "orange", label: "Orange" },
                        { value: "brown", label: "Brown" },
                        { value: "beige", label: "Beige" },
                        { value: "gold", label: "Gold" },
                        { value: "purple", label: "Purple" },
                        { value: "custom", label: "Custom Color" }
                      ]}
                    />
                    
                    {!["black", "white", "silver", "gray", "red", "blue", "green", "yellow", "orange", "brown", "beige", "gold", "purple"].includes(editableFields.color) && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-white/40 dark:bg-zinc-900/40 border border-white/20 dark:border-white/5">
                        <label className="text-sm text-zinc-600 dark:text-zinc-300">
                          Pick Custom Color:
                        </label>
                        <input
                          type="color"
                          value={editableFields.color}
                          onChange={(e) => setEditableFields(prev => ({ ...prev, color: e.target.value }))}
                          className="w-12 h-12 rounded cursor-pointer border-2 border-white/30 dark:border-white/10"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs text-zinc-500 dark:text-zinc-400">
                            Selected: {editableFields.color}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-white/40 dark:bg-zinc-900/40 border border-white/20 dark:border-white/5">
                      <div 
                        className="w-8 h-8 rounded border-2 border-white/30 dark:border-white/10"
                        style={{ backgroundColor: editableFields.color }}
                      />
                      <span className="text-sm text-zinc-600 dark:text-zinc-300">
                        Current Color Preview
                      </span>
                    </div>
                  </div>
                </div>
                
                <Button
                  onClick={handleSave}
                  disabled={!mileage || !editableFields.title || !editableFields.trim || !editableFields.transmission || !editableFields.drivetrain || !editableFields.color || saving}
                  className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Vehicle"
                  )}
                </Button>
              </div>
            </Card>
          )}
      </DialogContent>
    </Dialog>
  );
}

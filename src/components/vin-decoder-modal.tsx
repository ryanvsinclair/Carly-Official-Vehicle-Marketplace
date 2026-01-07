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
import { useTheme } from "next-themes";
import { themes } from "@/lib/themes";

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
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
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

  useState(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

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
      <DialogContent 
        className="max-w-4xl max-h-[90vh] overflow-y-auto backdrop-blur-2xl border"
        style={{
          backgroundColor: currentTheme.bg.card,
          borderColor: currentTheme.border.default
        }}
      >
          <div className="flex items-center gap-3">
            <input
              type="text"
              className="flex-1 px-4 py-3 rounded-lg transition-all duration-150"
              style={{
                backgroundColor: currentTheme.bg.secondary,
                border: `1px solid ${currentTheme.border.default}`,
                color: currentTheme.text.primary,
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
                e.currentTarget.style.borderColor = currentTheme.border.accent;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = currentTheme.border.default;
              }}
            />
            <button
              onClick={decodeVin}
              disabled={loading || vin.length !== 17}
              className="px-6 py-3 rounded-full font-medium transition-all duration-150"
              style={{
                backgroundColor: currentTheme.badge.bg,
                color: currentTheme.badge.text,
                border: `1px solid ${currentTheme.border.default}`,
                opacity: (loading || vin.length !== 17) ? 0.5 : 1,
                cursor: (loading || vin.length !== 17) ? 'not-allowed' : 'pointer'
              }}
              onMouseEnter={(e) => {
                if (!loading && vin.length === 17) {
                  e.currentTarget.style.opacity = '0.9';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '1';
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
            <div 
              className="p-4 rounded-lg border"
              style={{
                backgroundColor: theme === 'dark' ? 'rgba(220, 38, 38, 0.1)' : 'rgba(220, 38, 38, 0.05)',
                borderColor: theme === 'dark' ? 'rgba(220, 38, 38, 0.2)' : 'rgba(220, 38, 38, 0.1)',
                color: currentTheme.text.brand
              }}
            >
              {error}
            </div>
          )}

          {vehicleData && (
            <Card 
              className="p-6 backdrop-blur-xl border"
              style={{
                backgroundColor: currentTheme.bg.card,
                borderColor: currentTheme.border.default
              }}
            >
              <h3 
                className="text-xl font-semibold mb-4"
                style={{ color: currentTheme.text.brand }}
              >
                Decoded Vehicle Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {Object.entries(vehicleData).map(([key, value]) => (
                  <div
                    key={key}
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      borderColor: currentTheme.border.default
                    }}
                  >
                    <div 
                      className="text-xs uppercase tracking-wide mb-1"
                      style={{ color: currentTheme.text.secondary }}
                    >
                      {key}
                    </div>
                    <div 
                      className="text-sm font-medium"
                      style={{ color: currentTheme.text.primary }}
                    >
                      {value}
                    </div>
                  </div>
                ))}
              </div>
              
              <div 
                className="space-y-4 border-t pt-6"
                style={{ borderColor: currentTheme.border.default }}
              >
                <h4 
                  className="text-lg font-semibold mb-4"
                  style={{ color: currentTheme.text.primary }}
                >
                  Required Fields
                </h4>
                
                <div>
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Title (Required) *
                  </label>
                  <Input
                    placeholder="Enter vehicle title"
                    value={editableFields.title}
                    onChange={(e) => setEditableFields(prev => ({ ...prev, title: e.target.value }))}
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary
                    }}
                  />
                </div>

                <div>
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Trim (Required) *
                  </label>
                  <Input
                    placeholder="Enter trim level"
                    value={editableFields.trim}
                    onChange={(e) => setEditableFields(prev => ({ ...prev, trim: e.target.value }))}
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary
                    }}
                  />
                </div>

                <div>
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    VIN *
                  </label>
                  <Input
                    value={vin}
                    disabled
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.muted,
                      cursor: 'not-allowed',
                      opacity: 0.6
                    }}
                  />
                </div>

                <div>
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Kilometers (Required) *
                  </label>
                  <Input
                    type="number"
                    placeholder="Enter kilometers"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary
                    }}
                  />
                </div>

                <div>
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Transmission (Required) *
                  </label>
                  {editableFields.transmissionLocked ? (
                    <div>
                      <Input
                        value={editableFields.transmission.charAt(0).toUpperCase() + editableFields.transmission.slice(1)}
                        disabled
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                          color: currentTheme.text.muted,
                          cursor: 'not-allowed',
                          opacity: 0.6
                        }}
                      />
                      {editableFields.transmissionDescription && (
                        <p 
                          className="text-xs mt-1"
                          style={{ color: currentTheme.text.secondary }}
                        >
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
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Drivetrain (Required) *
                  </label>
                  {editableFields.drivetrainLocked ? (
                    <div>
                      <Input
                        value={editableFields.drivetrain.toUpperCase()}
                        disabled
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default,
                          color: currentTheme.text.muted,
                          cursor: 'not-allowed',
                          opacity: 0.6
                        }}
                      />
                      {editableFields.drivetrainDescription && (
                        <p 
                          className="text-xs mt-1"
                          style={{ color: currentTheme.text.secondary }}
                        >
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
                  <label 
                    className="text-xs uppercase tracking-wide mb-2 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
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
                  <label 
                    className="text-xs uppercase tracking-wide mb-3 block"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Color (Required) *
                  </label>
                  
                  {/* Preset Color Grid */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-12 gap-2">
                      {[
                        { name: 'Red', value: '#DC2626' },
                        { name: 'Orange', value: '#EA580C' },
                        { name: 'Yellow', value: '#EAB308' },
                        { name: 'Green', value: '#16A34A' },
                        { name: 'Blue', value: '#2563EB' },
                        { name: 'Purple', value: '#9333EA' },
                        { name: 'Brown', value: '#92400E' },
                        { name: 'Gold', value: '#D97706' },
                        { name: 'Silver', value: '#D1D5DB' },
                        { name: 'White', value: '#FFFFFF' },
                        { name: 'Black', value: '#000000' },
                        { name: 'Grey', value: '#6B7280' }
                      ].map((color) => {
                        const isSelected = editableFields.color?.toLowerCase() === color.name.toLowerCase() || 
                                          editableFields.color?.toUpperCase() === color.value.toUpperCase();
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => setEditableFields(prev => ({ ...prev, color: color.name.toLowerCase() }))}
                            className="relative group"
                            title={color.name}
                          >
                            <div 
                              className={`w-8 h-8 rounded-full cursor-pointer transition-all ${
                                isSelected 
                                  ? 'ring-4 scale-110' 
                                  : 'ring-2 hover:scale-105'
                              }`}
                              style={{ 
                                backgroundColor: color.value,
                                boxShadow: ['White', 'Silver'].includes(color.name) ? 'inset 0 0 0 1px rgba(0,0,0,0.1)' : undefined,
                                borderColor: isSelected ? currentTheme.border.accent : currentTheme.border.default
                              }}
                            >
                              {isSelected && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <svg 
                                    className="w-5 h-5 drop-shadow-lg" 
                                    fill="currentColor" 
                                    viewBox="0 0 20 20"
                                    style={{ color: currentTheme.badge.text }}
                                  >
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                </div>
                              )}
                            </div>
                            <span 
                              className="text-xs absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity"
                              style={{ color: currentTheme.text.secondary }}
                            >
                              {color.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    
                    {/* Custom Color Picker */}
                    <div 
                      className="pt-4 border-t"
                      style={{ borderColor: currentTheme.border.default }}
                    >
                      <label 
                        className="text-xs uppercase tracking-wide mb-2 block"
                        style={{ color: currentTheme.text.secondary }}
                      >
                        Or Choose Custom Color
                      </label>
                      <div 
                        className="flex items-center gap-3 p-3 rounded-lg border"
                        style={{
                          backgroundColor: currentTheme.bg.secondary,
                          borderColor: currentTheme.border.default
                        }}
                      >
                        <input
                          type="color"
                          value={['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'brown', 'gold', 'silver', 'white', 'black', 'grey'].includes(editableFields.color?.toLowerCase() || '') 
                            ? '#000000' 
                            : editableFields.color?.startsWith('#') 
                              ? editableFields.color 
                              : '#000000'}
                          onChange={(e) => setEditableFields(prev => ({ ...prev, color: e.target.value }))}
                          className="w-16 h-16 rounded-lg cursor-pointer border-2"
                          style={{ borderColor: currentTheme.border.default }}
                        />
                        <div className="flex flex-col gap-1">
                          <span 
                            className="text-sm font-medium"
                            style={{ color: currentTheme.text.primary }}
                          >
                            Custom Color Picker
                          </span>
                          <span 
                            className="text-xs"
                            style={{ color: currentTheme.text.secondary }}
                          >
                            {editableFields.color?.startsWith('#') ? editableFields.color.toUpperCase() : 'Select a color'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Current Selection Preview */}
                    <div 
                      className="flex items-center gap-3 p-3 rounded-lg border"
                      style={{
                        backgroundColor: currentTheme.bg.hover,
                        borderColor: currentTheme.border.default
                      }}
                    >
                      <div 
                        className="w-12 h-12 rounded-lg border-2 shadow-md"
                        style={{ 
                          borderColor: currentTheme.border.default,
                          backgroundColor: (() => {
                            const colorMap: Record<string, string> = {
                              'red': '#DC2626',
                              'orange': '#EA580C',
                              'yellow': '#EAB308',
                              'green': '#16A34A',
                              'blue': '#2563EB',
                              'purple': '#9333EA',
                              'brown': '#92400E',
                              'gold': '#D97706',
                              'silver': '#D1D5DB',
                              'white': '#FFFFFF',
                              'black': '#000000',
                              'grey': '#6B7280'
                            };
                            const colorLower = editableFields.color?.toLowerCase() || '';
                            if (colorMap[colorLower]) {
                              return colorMap[colorLower];
                            }
                            return editableFields.color?.startsWith('#') ? editableFields.color : '#000000';
                          })()
                        }}
                      />
                      <div className="flex flex-col">
                        <span 
                          className="text-xs"
                          style={{ color: currentTheme.text.secondary }}
                        >
                          Selected Color
                        </span>
                        <span 
                          className="text-sm font-semibold capitalize"
                          style={{ color: currentTheme.text.primary }}
                        >
                          {editableFields.color?.startsWith('#') ? `Custom (${editableFields.color.toUpperCase()})` : editableFields.color || 'None'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <Button
                  onClick={handleSave}
                  disabled={!mileage || !editableFields.title || !editableFields.trim || !editableFields.transmission || !editableFields.drivetrain || !editableFields.color || saving}
                  style={{
                    backgroundColor: currentTheme.badge.bg,
                    color: currentTheme.badge.text,
                    opacity: (!mileage || !editableFields.title || !editableFields.trim || !editableFields.transmission || !editableFields.drivetrain || !editableFields.color || saving) ? 0.5 : 1
                  }}
                  className="w-full py-6 text-lg font-semibold rounded-xl transition-all"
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

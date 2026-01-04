"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  transmissionLocked: boolean;
  drivetrainLocked: boolean;
}

export function VinDecoderModal({ open, onOpenChange, onVehicleSaved }: VinDecoderModalProps) {
  const [vin, setVin] = useState("");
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
          "Drive Type"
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
        
        setEditableFields({
          title: title,
          trim: trim,
          transmission: normalizedTransmission,
          transmissionDescription: decodedTransmissionFull,
          drivetrain: normalizedDrivetrain,
          drivetrainDescription: decodedDrivetrainFull,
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

    setSaving(true);
    setError("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to save vehicles");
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
          mileage: parseInt(mileage),
          price: 0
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
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 bg-clip-text text-transparent">
            VIN Decoder
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          <div className="flex gap-3">
            <Input
              placeholder="Enter 17-character VIN"
              value={vin}
              onChange={(e) => setVin(e.target.value.toUpperCase())}
              maxLength={17}
              className="flex-1 backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
            />
            <Button
              onClick={decodeVin}
              disabled={loading || vin.length !== 17}
              className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Decoding...
                </>
              ) : (
                "Decode VIN"
              )}
            </Button>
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
                    <Select
                      value={editableFields.transmission}
                      onValueChange={(value) => setEditableFields(prev => ({ 
                        ...prev, 
                        transmission: value as 'automatic' | 'manual' | 'cvt',
                        transmissionDescription: ''
                      }))}
                    >
                      <SelectTrigger className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10">
                        <SelectValue placeholder="Select transmission type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="automatic">Automatic</SelectItem>
                        <SelectItem value="manual">Manual</SelectItem>
                        <SelectItem value="cvt">CVT</SelectItem>
                      </SelectContent>
                    </Select>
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
                    <Select
                      value={editableFields.drivetrain}
                      onValueChange={(value) => setEditableFields(prev => ({ 
                        ...prev, 
                        drivetrain: value as 'fwd' | 'rwd' | 'awd' | '4wd',
                        drivetrainDescription: ''
                      }))}
                    >
                      <SelectTrigger className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10">
                        <SelectValue placeholder="Select drivetrain type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fwd">Front-Wheel Drive</SelectItem>
                        <SelectItem value="rwd">Rear-Wheel Drive</SelectItem>
                        <SelectItem value="awd">All-Wheel Drive</SelectItem>
                        <SelectItem value="4wd">Four-Wheel Drive</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2 block">
                    Fuel Type (Required) *
                  </label>
                  <Select
                    value={editableFields.fuelType}
                    onValueChange={(value) => setEditableFields(prev => ({ 
                      ...prev, 
                      fuelType: value as 'gas' | 'electric' | 'hybrid'
                    }))}
                  >
                    <SelectTrigger className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10">
                      <SelectValue placeholder="Select fuel type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gas">Gas</SelectItem>
                      <SelectItem value="electric">Electric</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Button
                  onClick={handleSave}
                  disabled={!mileage || !editableFields.title || !editableFields.trim || !editableFields.transmission || !editableFields.drivetrain || saving}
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
        </div>
      </DialogContent>
    </Dialog>
  );
}

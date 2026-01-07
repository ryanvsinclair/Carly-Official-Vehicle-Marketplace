'use client';

import { useState, useEffect } from 'react';
import { Loader2, Search, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTheme } from 'next-themes';
import { themes } from '@/lib/themes';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ExpandableVinInputProps {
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

export function ExpandableVinInput({ onVehicleSaved }: ExpandableVinInputProps) {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [vin, setVin] = useState('');
  const [loading, setLoading] = useState(false);
  const [decoded, setDecoded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [vehicleData, setVehicleData] = useState<VehicleData | null>(null);
  const [mileage, setMileage] = useState('');
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editableFields, setEditableFields] = useState<EditableFields>({
    title: '',
    trim: '',
    transmission: '',
    transmissionDescription: '',
    drivetrain: '',
    drivetrainDescription: '',
    fuelType: 'gas',
    color: 'black',
    bodyType: '',
    transmissionLocked: false,
    drivetrainLocked: false
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  const normalizeTransmission = (fullDescription: string): 'automatic' | 'manual' | 'cvt' | '' => {
    const lower = fullDescription.toLowerCase();
    if (lower.includes('cvt')) return 'cvt';
    if (lower.includes('manual') || lower.includes('mt')) return 'manual';
    if (lower.includes('auto') || lower.includes('at')) return 'automatic';
    return '';
  };

  const normalizeDrivetrain = (fullDescription: string): 'fwd' | 'rwd' | 'awd' | '4wd' | '' => {
    const lower = fullDescription.toLowerCase();
    if (lower.includes('4wd') || lower.includes('4x4')) return '4wd';
    if (lower.includes('awd') || lower.includes('all')) return 'awd';
    if (lower.includes('rwd') || lower.includes('rear')) return 'rwd';
    if (lower.includes('fwd') || lower.includes('front')) return 'fwd';
    return '';
  };

  const handleDecode = async () => {
    if (!vin || vin.length !== 17) {
      setError('Please enter a valid 17-character VIN');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/${vin}?format=json`
      );
      const result = await response.json();

      if (result.Results) {
        const dataMap: VehicleData = {};
        result.Results.forEach((item: any) => {
          if (item.Value) {
            dataMap[item.Variable] = item.Value;
          }
        });

        setVehicleData(dataMap);

        const year = dataMap['Model Year'] || '';
        const make = dataMap['Make'] || '';
        const model = dataMap['Model'] || '';
        const trim = dataMap['Trim'] || '';
        const bodyType = dataMap['Body Class'] || '';
        const decodedTransmissionFull = dataMap['Transmission Style'] || '';
        const decodedDrivetrainFull = dataMap['Drive Type'] || '';

        const normalizedTransmission = normalizeTransmission(decodedTransmissionFull);
        const normalizedDrivetrain = normalizeDrivetrain(decodedDrivetrainFull);

        const title = `${year} ${make} ${model}${trim ? ` ${trim}` : ''}`.trim();

        setEditableFields({
          title: title,
          trim: trim,
          transmission: normalizedTransmission,
          transmissionDescription: decodedTransmissionFull,
          drivetrain: normalizedDrivetrain,
          drivetrainDescription: decodedDrivetrainFull,
          fuelType: 'gas',
          color: 'black',
          bodyType: bodyType,
          transmissionLocked: normalizedTransmission !== '',
          drivetrainLocked: normalizedDrivetrain !== ''
        });

        setSidebarOpen(true);
        setDecoded(true);
      }
    } catch (err) {
      setError('Failed to decode VIN. Please try again.');
      setDecoded(false);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setVin('');
    setDecoded(false);
    setVehicleData(null);
    setMileage('');
    setError('');
    setSidebarOpen(false);
    setEditableFields({
      title: '',
      trim: '',
      transmission: '',
      transmissionDescription: '',
      drivetrain: '',
      drivetrainDescription: '',
      fuelType: 'gas',
      color: 'black',
      bodyType: '',
      transmissionLocked: false,
      drivetrainLocked: false
    });
  };

  async function handleSave() {
    if (!mileage) {
      setError('Please enter kilometers to save');
      return;
    }

    if (parseInt(mileage) < 0) {
      setError('Kilometers cannot be negative');
      return;
    }

    if (!editableFields.title) {
      setError('Title is required');
      return;
    }

    if (!editableFields.trim) {
      setError('Trim is required');
      return;
    }

    if (!editableFields.transmission) {
      setError('Transmission is required');
      return;
    }

    if (!editableFields.drivetrain) {
      setError('Drivetrain is required');
      return;
    }

    if (!editableFields.color) {
      setError('Color is required');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError('You must be logged in to save vehicles');
        setSaving(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('postal_code, city, province, country, latitude, longitude')
        .eq('id', user.id)
        .single();

      if (profileError || !profile) {
        setError('Unable to retrieve your location. Please update your profile.');
        setSaving(false);
        return;
      }

      const year = vehicleData?.['Model Year'] || '';
      const make = vehicleData?.['Make'] || '';
      const model = vehicleData?.['Model'] || '';

      const { error: insertError } = await supabase
        .from('listings')
        .insert({
          user_id: user.id,
          vin: vin,
          status: 'staged',
          condition: 'used',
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
        console.error('Insert error:', insertError);
        if (insertError.code === '23505') {
          setError('This VIN has already been uploaded');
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
      console.error('Save vehicle error:', err);
      setError(`Failed to save vehicle: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setSaving(false);
    }
  }

  return (
    <div className="relative">
      {/* Single Container - No Layout Swap */}
      <div
        className="flex items-center gap-3 px-4 py-3 rounded-full transition-all duration-200"
        style={{
          backgroundColor: currentTheme.bg.secondary,
          border: `1px solid ${currentTheme.border}`,
        }}
      >
        <Input
          value={vin}
          onChange={(e) => {
            setVin(e.target.value.toUpperCase());
            if (error) setError('');
            if (decoded) setDecoded(false);
          }}
          placeholder="Enter VIN (17 characters)"
          maxLength={17}
          className="flex-1 border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"
          style={{
            color: currentTheme.text.primary,
          }}
          disabled={loading}
        />

        {/* Circular Action Button */}
        <button
          onClick={handleDecode}
          disabled={loading || vin.length !== 17}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-all disabled:opacity-50"
          style={{
            backgroundColor: currentTheme.badge.bg,
            color: currentTheme.badge.text,
          }}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : decoded ? (
            <Check className="w-5 h-5" />
          ) : (
            <Search className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <p className="absolute top-full mt-2 text-sm text-red-500">{error}</p>
      )}

      {/* Sidebar */}
      {sidebarOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={handleClose}
          />

          {/* Sidebar Panel */}
          <div
            className="fixed top-0 right-0 h-full w-full md:w-[500px] z-50 shadow-2xl overflow-y-auto"
            style={{ backgroundColor: currentTheme.bg.primary }}
          >
            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: currentTheme.border }}>
                <h2 className="text-2xl font-bold" style={{ color: currentTheme.text.brand }}>
                  Vehicle Details
                </h2>
                <button
                  onClick={handleClose}
                  className="p-2 hover:opacity-70 transition-opacity rounded-full"
                  style={{ backgroundColor: currentTheme.bg.secondary }}
                >
                  <X className="w-5 h-5" style={{ color: currentTheme.text.secondary }} />
                </button>
              </div>

              {/* VIN Display */}
              <div className="p-4 rounded-lg" style={{ backgroundColor: currentTheme.bg.secondary }}>
                <p className="text-sm font-medium mb-1" style={{ color: currentTheme.text.secondary }}>
                  VIN Number
                </p>
                <p className="text-lg font-mono" style={{ color: currentTheme.text.primary }}>
                  {vin}
                </p>
              </div>

              {/* Editable Fields */}
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Title
                  </Label>
                  <Input
                    value={editableFields.title}
                    onChange={(e) => setEditableFields({ ...editableFields, title: e.target.value })}
                    className="mt-1"
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      color: currentTheme.text.primary,
                      borderColor: currentTheme.border,
                    }}
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Trim
                  </Label>
                  <Input
                    value={editableFields.trim}
                    onChange={(e) => setEditableFields({ ...editableFields, trim: e.target.value })}
                    className="mt-1"
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      color: currentTheme.text.primary,
                      borderColor: currentTheme.border,
                    }}
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Mileage (km)
                  </Label>
                  <Input
                    type="number"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    placeholder="Enter kilometers"
                    className="mt-1"
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      color: currentTheme.text.primary,
                      borderColor: currentTheme.border,
                    }}
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Transmission
                  </Label>
                  <Select
                    value={editableFields.transmission}
                    onValueChange={(value: any) =>
                      setEditableFields({ ...editableFields, transmission: value })
                    }
                  >
                    <SelectTrigger
                      className="mt-1"
                      style={{
                        backgroundColor: currentTheme.bg.secondary,
                        color: currentTheme.text.primary,
                        borderColor: currentTheme.border,
                      }}
                    >
                      <SelectValue placeholder="Select transmission" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="automatic">Automatic</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="cvt">CVT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Drivetrain
                  </Label>
                  <Select
                    value={editableFields.drivetrain}
                    onValueChange={(value: any) =>
                      setEditableFields({ ...editableFields, drivetrain: value })
                    }
                  >
                    <SelectTrigger
                      className="mt-1"
                      style={{
                        backgroundColor: currentTheme.bg.secondary,
                        color: currentTheme.text.primary,
                        borderColor: currentTheme.border,
                      }}
                    >
                      <SelectValue placeholder="Select drivetrain" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fwd">FWD</SelectItem>
                      <SelectItem value="rwd">RWD</SelectItem>
                      <SelectItem value="awd">AWD</SelectItem>
                      <SelectItem value="4wd">4WD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Fuel Type
                  </Label>
                  <Select
                    value={editableFields.fuelType}
                    onValueChange={(value: any) =>
                      setEditableFields({ ...editableFields, fuelType: value })
                    }
                  >
                    <SelectTrigger
                      className="mt-1"
                      style={{
                        backgroundColor: currentTheme.bg.secondary,
                        color: currentTheme.text.primary,
                        borderColor: currentTheme.border,
                      }}
                    >
                      <SelectValue placeholder="Select fuel type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gas">Gas</SelectItem>
                      <SelectItem value="electric">Electric</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-medium" style={{ color: currentTheme.text.primary }}>
                    Color
                  </Label>
                  <Input
                    value={editableFields.color}
                    onChange={(e) => setEditableFields({ ...editableFields, color: e.target.value })}
                    className="mt-1"
                    style={{
                      backgroundColor: currentTheme.bg.secondary,
                      color: currentTheme.text.primary,
                      borderColor: currentTheme.border,
                    }}
                  />
                </div>
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-3 rounded-lg" style={{ backgroundColor: currentTheme.badge.inactive }}>
                  <p className="text-sm text-red-500">{error}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleClose}
                  variant="outline"
                  className="flex-1"
                  style={{
                    borderColor: currentTheme.border,
                    color: currentTheme.text.secondary,
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1"
                  style={{
                    backgroundColor: currentTheme.badge.bg,
                    color: currentTheme.badge.text,
                  }}
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Vehicle'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/use-toast";
import { Check, X, Upload, AlertCircle } from "lucide-react";

interface PublishChecklistModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: any;
  onPublishSuccess: () => void;
}

const REQUIRED_PHOTO_ANGLES = [
  "Front",
  "Back",
  "Front Left Corner",
  "Front Right Corner",
  "Rear Left Corner",
  "Rear Right Corner",
  "Dashboard",
  "Trunk",
  "Rear Seats"
];

export function PublishChecklistModal({ 
  open, 
  onOpenChange, 
  vehicle,
  onPublishSuccess 
}: PublishChecklistModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<"checklist" | "confirmation">("checklist");
  const [loading, setLoading] = useState(false);

  // Form fields
  const [price, setPrice] = useState(vehicle?.price?.toString() || "");
  const [currentKm, setCurrentKm] = useState(vehicle?.mileage?.toString() || "");
  const [description, setDescription] = useState(vehicle?.description || "");
  const [carfaxLink, setCarfaxLink] = useState("");
  const [safetyDoc, setSafetyDoc] = useState<File | null>(null);
  
  // Confirmation checkboxes
  const [confirmedPhotos, setConfirmedPhotos] = useState(false);
  const [confirmedInfo, setConfirmedInfo] = useState(false);
  const [confirmedKm, setConfirmedKm] = useState(false);

  const [photoCount, setPhotoCount] = useState(0);
  const [loadingPhotos, setLoadingPhotos] = useState(true);

  const checkPhotoCount = async () => {
    setLoadingPhotos(true);
    try {
      const { data: photos } = await supabase.storage
        .from('vehicle-images')
        .list(`listings/${vehicle.id}/`, {
          limit: 100,
          offset: 0,
        });
      
      setPhotoCount(photos?.length || 0);
    } catch (error) {
      console.error('Error checking photos:', error);
    } finally {
      setLoadingPhotos(false);
    }
  };

  // Check photo count on modal open
  useEffect(() => {
    if (open && vehicle?.id) {
      checkPhotoCount();
    }
  }, [open, vehicle?.id]);

  const handleNext = () => {
    // Validation
    if (!price || parseFloat(price) <= 0) {
      toast({
        title: "Price Required",
        description: "Please enter a valid price for your vehicle.",
        variant: "destructive"
      });
      return;
    }

    if (!currentKm || parseInt(currentKm) < 0) {
      toast({
        title: "Kilometers Required",
        description: "Please enter the current kilometers reading.",
        variant: "destructive"
      });
      return;
    }

    if (!description || description.trim().length < 10) {
      toast({
        title: "Description Required",
        description: "Please provide a description of at least 10 characters for your vehicle.",
        variant: "destructive"
      });
      return;
    }

    if (photoCount < 9) {
      toast({
        title: "Insufficient Photos",
        description: "You need at least 9 photos with the specified angles to publish.",
        variant: "destructive"
      });
      return;
    }

    setStep("confirmation");
  };

  const handlePublish = async () => {
    if (!confirmedPhotos || !confirmedInfo || !confirmedKm) {
      toast({
        title: "Confirmation Required",
        description: "Please confirm all statements before publishing.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Determine verification status
      const hasCarfax = carfaxLink.trim() !== "";
      const hasSafety = safetyDoc !== null;
      const verificationStatus = hasCarfax && hasSafety ? "verified" : "standard";

      // Upload safety document if provided
      if (safetyDoc) {
        const fileExt = safetyDoc.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `listings/${vehicle.id}/safety-inspection/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, safetyDoc, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          throw new Error('Failed to upload safety document');
        }

        // Save document record
        await supabase.from('vehicle_documents').insert({
          listing_id: vehicle.id,
          document_type: 'safety_inspection',
          source: 'seller_uploaded',
          bucket: 'documents',
          file_path: filePath
        });
      }

      // Save Carfax link if provided
      if (hasCarfax) {
        const { data: existing } = await supabase
          .from('vehicle_documents')
          .select('id')
          .eq('listing_id', vehicle.id)
          .eq('document_type', 'carfax_link')
          .single();

        if (existing) {
          await supabase
            .from('vehicle_documents')
            .update({ 
              url: carfaxLink,
              updated_at: new Date().toISOString()
            })
            .eq('id', existing.id);
        } else {
          await supabase.from('vehicle_documents').insert({
            listing_id: vehicle.id,
            document_type: 'carfax_link',
            source: 'seller_uploaded',
            url: carfaxLink
          });
        }
      }

      // Update listing
      const { error: updateError } = await supabase
        .from('listings')
        .update({
          price: parseFloat(price),
          mileage: parseInt(currentKm),
          description: description.trim(),
          status: 'published',
          verification_status: verificationStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', vehicle.id);

      if (updateError) {
        throw updateError;
      }

      toast({
        title: "Vehicle Published!",
        description: `Your vehicle is now live on the marketplace${verificationStatus === 'verified' ? ' with Carly Verified badge' : ''}.`
      });

      onPublishSuccess();
      onOpenChange(false);
      resetModal();

    } catch (error: any) {
      console.error('Publish error:', error);
      toast({
        title: "Publishing Failed",
        description: error.message || "Failed to publish vehicle",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const resetModal = () => {
    setStep("checklist");
    setConfirmedPhotos(false);
    setConfirmedInfo(false);
    setConfirmedKm(false);
  };

  const handleClose = () => {
    onOpenChange(false);
    resetModal();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border-red-500/20 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-red-600 to-yellow-600 bg-clip-text text-transparent">
            {step === "checklist" ? "Publish Vehicle Checklist" : "Confirm & Publish"}
          </DialogTitle>
        </DialogHeader>

        {step === "checklist" ? (
          <div className="space-y-6 mt-4">
            {/* Photo Check */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Vehicle Photos</h3>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${photoCount >= 9 ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-red-500/20 text-red-700 dark:text-red-400'}`}>
                  {loadingPhotos ? "Checking..." : `${photoCount} / 9 photos`}
                  {!loadingPhotos && (photoCount >= 9 ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />)}
                </div>
              </div>
              <div className="bg-zinc-100 dark:bg-zinc-800/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground mb-2">Required photo angles:</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {REQUIRED_PHOTO_ANGLES.map((angle) => (
                    <div key={angle} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-600" />
                      {angle}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Price */}
            <div className="space-y-2">
              <Label htmlFor="price" className="text-base font-semibold">
                Listing Price <span className="text-red-500">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                placeholder="Enter price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
              />
            </div>

            {/* Current Kilometers */}
            <div className="space-y-2">
              <Label htmlFor="currentKm" className="text-base font-semibold">
                Current Kilometers <span className="text-red-500">*</span>
              </Label>
              <Input
                id="currentKm"
                type="number"
                placeholder="Enter current kilometers"
                value={currentKm}
                onChange={(e) => setCurrentKm(e.target.value)}
                className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
              />
              <p className="text-sm text-muted-foreground">
                Ensure this is the most up-to-date reading
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description" className="text-base font-semibold">
                Vehicle Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder="Describe your vehicle's condition, features, service history, and anything else buyers should know..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10 min-h-[120px]"
              />
              <p className="text-sm text-muted-foreground">
                Minimum 10 characters required
              </p>
            </div>

            {/* Carly Verified Section */}
            <div className="border-t pt-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-red-600 to-yellow-600" />
                <h3 className="font-semibold text-lg">Get Carly Verified Badge (Optional)</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Upload both documents below to earn the Carly Verified badge and increase buyer trust
              </p>

              {/* Carfax Link */}
              <div className="space-y-2">
                <Label htmlFor="carfax" className="text-base font-medium">
                  Carfax Report Link
                </Label>
                <Input
                  id="carfax"
                  type="url"
                  placeholder="https://www.carfax.com/..."
                  value={carfaxLink}
                  onChange={(e) => setCarfaxLink(e.target.value)}
                  className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
                />
              </div>

              {/* Safety Document */}
              <div className="space-y-2">
                <Label htmlFor="safety" className="text-base font-medium">
                  Safety Inspection Document
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="safety"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setSafetyDoc(e.target.files?.[0] || null)}
                    className="backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 border-white/30 dark:border-white/10"
                  />
                  {safetyDoc && <Check className="w-5 h-5 text-green-600" />}
                </div>
                <p className="text-sm text-muted-foreground">
                  {safetyDoc ? `Selected: ${safetyDoc.name}` : 'Upload PDF, JPG, or PNG'}
                </p>
              </div>
            </div>

            <Button
              onClick={handleNext}
              disabled={loading || photoCount < 9}
              className="w-full bg-gradient-to-r from-red-600 to-yellow-600 hover:from-red-700 hover:to-yellow-700"
            >
              Next: Review & Confirm
            </Button>
          </div>
        ) : (
          <div className="space-y-6 mt-4">
            {/* Warning Banner */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-amber-900 dark:text-amber-200 mb-1">
                  Important Notice
                </p>
                <p className="text-amber-800 dark:text-amber-300">
                  If any information is incorrect or photos do not meet requirements, your listing will be taken down.
                </p>
              </div>
            </div>

            {/* Confirmation Checkboxes */}
            <div className="space-y-4">
              <p className="font-semibold">Please confirm the following:</p>
              
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={confirmedPhotos}
                  onChange={(e) => setConfirmedPhotos(e.target.checked)}
                  className="w-5 h-5 mt-0.5 text-red-600 rounded border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm group-hover:text-red-600 transition-colors">
                  I have uploaded 9 photos with the correct specified angles (Front, Back, 4 Corners, Dashboard, Trunk, Rear Seats)
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={confirmedInfo}
                  onChange={(e) => setConfirmedInfo(e.target.checked)}
                  className="w-5 h-5 mt-0.5 text-red-600 rounded border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm group-hover:text-red-600 transition-colors">
                  All vehicle information is accurate
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={confirmedKm}
                  onChange={(e) => setConfirmedKm(e.target.checked)}
                  className="w-5 h-5 mt-0.5 text-red-600 rounded border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm group-hover:text-red-600 transition-colors">
                  The kilometers reading is up to date
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setStep("checklist")}
                disabled={loading}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                onClick={handlePublish}
                disabled={!confirmedPhotos || !confirmedInfo || !confirmedKm || loading}
                className="flex-1 bg-gradient-to-r from-red-600 to-yellow-600 hover:from-red-700 hover:to-yellow-700"
              >
                {loading ? "Publishing..." : "Confirm & Publish"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState, useEffect, useRef } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { VinDecoderModal } from "@/components/vin-decoder-modal";
import { PublishChecklistModal } from "@/components/publish-checklist-modal";
import ImageUploadModal from "@/components/image-upload-modal";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Edit2, Check, X, Copy, FileText, Upload, Image as ImageIcon, Loader2, Eye, Images, Trash2, ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Toaster } from "@/components/ui/toaster";

export default function GaragePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [vinModalOpen, setVinModalOpen] = useState(false);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [editingVehicle, setEditingVehicle] = useState<string | null>(null);
  const [editMileage, setEditMileage] = useState<number>(0);
  const [copiedVin, setCopiedVin] = useState<string | null>(null);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [selectedVehicleForDocs, setSelectedVehicleForDocs] = useState<any>(null);
  const [carfaxLink, setCarfaxLink] = useState("");
  const [photoFiles, setPhotoFiles] = useState<FileList | null>(null);
  const [inspectionFile, setInspectionFile] = useState<File | null>(null);
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [hoveredVehicle, setHoveredVehicle] = useState<string | null>(null);
  const [vinDetailsModalOpen, setVinDetailsModalOpen] = useState(false);
  const [selectedVehicleForDetails, setSelectedVehicleForDetails] = useState<any>(null);
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [imageManagementOpen, setImageManagementOpen] = useState(false);
  const [selectedVehicleForImages, setSelectedVehicleForImages] = useState<any>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [selectedVehicleForPublish, setSelectedVehicleForPublish] = useState<any>(null);



  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadVehicles();
    }
  }, [user]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/");
    } else {
      setUser(user);
    }
    setLoading(false);
  };

  const loadVehicles = async () => {
    const { data, error } = await supabase
      .from("listings")
      .select(`
        *,
        vehicle_images (
          id,
          path,
          is_primary,
          sort_order
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setVehicles(data);
    }
  };

  // Derived views from unified state
  const stagedVehicles = vehicles.filter(v => v.status === 'staged');
  const publishedVehicles = vehicles.filter(v => v.status === 'published');
  const archivedVehicles = vehicles.filter(v => v.status === 'archived');

  // Handle click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };

    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownOpen]);

  const handleUpdateMileage = async (vehicleId: string) => {
    const { error } = await supabase
      .from("listings")
      .update({ mileage: editMileage })
      .eq("id", vehicleId);

    if (!error) {
      setEditingVehicle(null);
      loadVehicles();
    }
  };

  const handleCopyVin = async (vin: string) => {
    await navigator.clipboard.writeText(vin);
    setCopiedVin(vin);
    setTimeout(() => setCopiedVin(null), 2000);
  };

  const handleOpenDocs = (vehicle: any) => {
    setSelectedVehicleForDocs(vehicle);
    setDocsModalOpen(true);
    setCarfaxLink("");
    setPhotoFiles(null);
    setInspectionFile(null);
  };

  const handleSaveDocs = async () => {
    if (!selectedVehicleForDocs) return;

    setUploadingDocs(true);
    const listingId = selectedVehicleForDocs.id;
    
    try {
      // Upload vehicle images
      if (photoFiles && photoFiles.length > 0) {
        const uploadedImages = [];
        
        for (let i = 0; i < photoFiles.length; i++) {
          const file = photoFiles[i];
          const fileExt = file.name.split('.').pop();
          const fileName = `${crypto.randomUUID()}.${fileExt}`;
          const filePath = `listings/${listingId}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('vehicle-images')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) {
            console.error('Image upload error:', uploadError);
            throw new Error(`Failed to upload image ${file.name}`);
          }

          // Save metadata to database
          const { error: dbError } = await supabase
            .from('vehicle_images')
            .insert({
              listing_id: listingId,
              bucket: 'vehicle-images',
              path: filePath,
              sort_order: i,
              is_primary: i === 0
            });

          if (dbError) {
            console.error('Image metadata error:', dbError);
            throw new Error(`Failed to save image metadata for ${file.name}`);
          }

          uploadedImages.push(filePath);
        }

        toast({
          title: "Photos uploaded",
          description: `${uploadedImages.length} photo(s) uploaded successfully`,
        });
      }

      // Upload safety inspection document
      if (inspectionFile) {
        const fileExt = inspectionFile.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `listings/${listingId}/safety-inspection/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, inspectionFile, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.error('Document upload error:', uploadError);
          throw new Error('Failed to upload safety inspection document');
        }

        // Save metadata to database
        const { error: dbError } = await supabase
          .from('vehicle_documents')
          .insert({
            listing_id: listingId,
            document_type: 'safety_inspection',
            source: 'seller_uploaded',
            bucket: 'documents',
            path: filePath
          });

        if (dbError) {
          console.error('Document metadata error:', dbError);
          throw new Error('Failed to save document metadata');
        }

        toast({
          title: "Document uploaded",
          description: "Safety inspection document uploaded successfully",
        });
      }

      // Save Carfax link
      if (carfaxLink.trim()) {
        // Check if carfax link already exists
        const { data: existing } = await supabase
          .from('vehicle_documents')
          .select('id')
          .eq('listing_id', listingId)
          .eq('document_type', 'carfax_link')
          .single();

        if (existing) {
          // Update existing
          const { error: updateError } = await supabase
            .from('vehicle_documents')
            .update({ 
              url: carfaxLink,
              updated_at: new Date().toISOString()
            })
            .eq('id', existing.id);

          if (updateError) {
            throw new Error('Failed to update Carfax link');
          }
        } else {
          // Insert new
          const { error: insertError } = await supabase
            .from('vehicle_documents')
            .insert({
              listing_id: listingId,
              document_type: 'carfax_link',
              source: 'seller_uploaded',
              url: carfaxLink
            });

          if (insertError) {
            throw new Error('Failed to save Carfax link');
          }
        }

        toast({
          title: "Carfax link saved",
          description: "Carfax report link provided by seller has been saved",
        });
      }

      toast({
        title: "Documents saved",
        description: "All vehicle documents have been saved successfully",
      });

      setDocsModalOpen(false);
      setCarfaxLink("");
      setPhotoFiles(null);
      setInspectionFile(null);
      
      // Reload vehicles to show new images
      loadVehicles();
      
    } catch (error: any) {
      console.error('Save docs error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingDocs(false);
    }
  };

  const handleUnpublish = async (vehicleId: string) => {
    const confirmed = window.confirm(
      "You are about to remove your vehicle from public view. Do you wish to proceed?"
    );

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('listings')
        .update({ 
          status: 'staged',
          updated_at: new Date().toISOString()
        })
        .eq('id', vehicleId);

      if (error) throw error;

      toast({
        title: "Listing Removed",
        description: "Your vehicle has been removed from public view."
      });

      loadVehicles();
    } catch (error: any) {
      console.error('Unpublish error:', error);
      toast({
        title: "Error",
        description: "Failed to remove listing",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="flex-1 mt-20 px-12 pb-20 fade-in">
        <div className="max-w-7xl mx-auto overflow-visible pt-8">
          <h1 className="text-6xl md:text-7xl font-bold mb-8 gradient-text leading-[1.15] pb-2" style={{ textShadow: '0 0 40px rgba(99, 102, 241, 0.5), 0 0 80px rgba(139, 92, 246, 0.3)' }}>
            My Garage
          </h1>
        </div>

        <div className="max-w-7xl mx-auto">
        {/* Status Filter Dropdown */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex gap-4">
          <div className="relative min-w-[200px]" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-full px-5 py-3.5 pr-11 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-900 dark:text-zinc-100 shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-150 cursor-pointer text-left"
            >
              {statusFilter === "all" ? "All Vehicles" : 
               statusFilter === "staged" ? "Drafts" : 
               statusFilter === "published" ? "Published" : "Archived"}
            </button>
            <ChevronDown className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-zinc-500 dark:text-zinc-400 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
            
            {dropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                {[
                  { value: "all", label: "All Vehicles" },
                  { value: "staged", label: "Drafts" },
                  { value: "published", label: "Published" },
                  { value: "archived", label: "Archived" }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      setStatusFilter(option.value);
                      setDropdownOpen(false);
                    }}
                    className={`w-full px-5 py-3.5 text-left text-sm transition-colors duration-100 ${
                      statusFilter === option.value
                        ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium"
                        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          </div>
          {statusFilter === "staged" && (
            <button 
              onClick={() => setVinModalOpen(true)}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              Upload Vehicle
            </button>
          )}
        </div>

        {/* Vehicle Grid */}
        <div className="mt-8 fade-up">
          {(() => {
            let filteredVehicles = statusFilter === "all" 
              ? vehicles 
              : statusFilter === "staged"
              ? stagedVehicles
              : statusFilter === "published"
              ? publishedVehicles
              : archivedVehicles;

            const statusDescription = 
              statusFilter === "all" 
                ? "All your vehicle listings"
                : statusFilter === "staged"
                ? "Draft listings - not visible to the public"
                : statusFilter === "published"
                ? "Published listings - visible on the marketplace"
                : "Archived listings - removed from circulation";

            return (
              <div>
                <p className="text-muted-foreground mb-6">{statusDescription}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredVehicles.length === 0 ? (
                    <p className="text-muted-foreground col-span-full text-center py-12">
                      No vehicles {statusFilter === "all" ? "found" : "in this category"}
                    </p>
                  ) : (
                    filteredVehicles.map((vehicle) => {
                    const primaryImage = vehicle.vehicle_images?.find((img: any) => img.is_primary) || vehicle.vehicle_images?.[0];
                    const imageUrl = primaryImage 
                      ? supabase.storage.from('vehicle-images').getPublicUrl(primaryImage.path).data.publicUrl
                      : null;

                    return (
                    <div
                      key={vehicle.id}
                      className={`rounded-xl backdrop-blur-xl bg-white/60 dark:bg-zinc-800/60 font-inter overflow-hidden transition-all duration-300 ${
                        hoveredVehicle === vehicle.id 
                          ? 'border-indigo-500 shadow-[0_0_30px_rgba(79,70,229,0.3)]' 
                          : 'border-white/30 dark:border-white/10'
                      }`}
                    >
                      {/* Image Preview Section */}
                      <div 
                        className="image-preview w-full h-64 relative cursor-pointer hover:opacity-90 transition-opacity group"
                        style={{
                          background: imageUrl 
                            ? `url(${imageUrl}) center/cover` 
                            : 'linear-gradient(135deg, rgba(79, 70, 229, 0.5), rgba(168, 85, 247, 0.5))'
                        }}
                        onClick={() => {
                          if (imageUrl) {
                            setPreviewImageUrl(imageUrl);
                            setSelectedVehicleForImages(vehicle);
                            setImagePreviewOpen(true);
                          } else {
                            // Open image upload modal
                            setSelectedVehicleForImages(vehicle);
                            setImageManagementOpen(true);
                          }
                          // setSelectedVehicleForDocs(vehicle);
                          // setDocsModalOpen(true);
                        }}
                      >
                        {!imageUrl && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <ImageIcon className="w-16 h-16 text-white/40" />
                          </div>
                        )}
                        {!imageUrl && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Upload className="w-8 h-8 text-white" />
                          </div>
                        )}
                        {imageUrl && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Eye className="w-8 h-8 text-white" />
                          </div>
                        )}
                      </div>

                      <div 
                        className="p-6 cursor-pointer relative"
                        onMouseEnter={() => setHoveredVehicle(vehicle.id)}
                        onMouseLeave={() => setHoveredVehicle(null)}
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (!target.closest('button') && !target.closest('.image-preview')) {
                            setSelectedVehicleForDetails(vehicle);
                            setVinDetailsModalOpen(true);
                          }
                        }}
                      >
                        {/* <div className="absolute inset-0 bg-black/20 dark:bg-black/40 opacity-0 group-hover/bottom:opacity-100 transition-opacity pointer-events-none"></div> */}
                        <div className="space-y-3">
                        <h3 className="text-base font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                          {vehicle.year} {vehicle.make} {vehicle.model}
                        </h3>
                        {vehicle.trim && (
                          <p className="text-base text-muted-foreground">{vehicle.trim}</p>
                        )}
                        <div className="space-y-2 text-base">
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">VIN:</span>
                            <div className="flex items-center gap-2">
                              <span>{vehicle.vin}</span>
                              <button
                                onClick={() => handleCopyVin(vehicle.vin)}
                                className="p-1 hover:bg-primary/20 rounded transition-colors"
                                title="Copy VIN"
                              >
                                {copiedVin === vehicle.vin ? (
                                  <Check className="w-4 h-4 text-green-600" />
                                ) : (
                                  <Copy className="w-4 h-4 text-primary" />
                                )}
                              </button>
                            </div>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Kilometers:</span>
                            {editingVehicle === vehicle.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  value={editMileage}
                                  onChange={(e) => setEditMileage(parseInt(e.target.value))}
                                  className="w-24 px-2 py-1 rounded-md bg-white/80 dark:bg-zinc-900/80 border border-border text-base"
                                />
                                <button
                                  onClick={() => handleUpdateMileage(vehicle.id)}
                                  className="p-1 hover:bg-green-500/20 rounded transition-colors"
                                >
                                  <Check className="w-4 h-4 text-green-600" />
                                </button>
                                <button
                                  onClick={() => setEditingVehicle(null)}
                                  className="p-1 hover:bg-red-500/20 rounded transition-colors"
                                >
                                  <X className="w-4 h-4 text-red-600" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span>{vehicle.mileage?.toLocaleString()} km</span>
                                <button
                                  onClick={() => {
                                    setEditingVehicle(vehicle.id);
                                    setEditMileage(vehicle.mileage || 0);
                                  }}
                                  className="p-1 hover:bg-primary/20 rounded transition-colors"
                                >
                                  <Edit2 className="w-4 h-4 text-primary" />
                                </button>
                              </div>
                            )}
                          </div>
                          {vehicle.transmission && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Transmission:</span>
                              <span>{vehicle.transmission}</span>
                            </div>
                          )}
                          {vehicle.drivetrain && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Drivetrain:</span>
                              <span>{vehicle.drivetrain}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Condition:</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              vehicle.condition === 'new' 
                                ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                                : vehicle.condition === 'cpo'
                                ? 'bg-purple-500/20 text-purple-600 dark:text-purple-400'
                                : 'bg-zinc-500/20 text-zinc-600 dark:text-zinc-400'
                            }`}>
                              {vehicle.condition === 'new' ? 'New' : vehicle.condition === 'cpo' ? 'CPO' : 'Used'}
                            </span>
                          </div>
                        </div>
                        <div className="pt-4 flex gap-2.5 justify-between items-center">
                            <div className="flex gap-2.5">
                            <button 
                              onClick={() => handleOpenDocs(vehicle)}
                              className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:opacity-90 transition-opacity flex items-center justify-center"
                              title="Docs"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => {
                                setSelectedVehicleForImages(vehicle);
                                setImageManagementOpen(true);
                              }}
                              className="w-10 h-10 rounded-full border border-indigo-600 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/10 transition-colors flex items-center justify-center"
                              title="Images"
                            >
                              <Images className="w-4 h-4" />
                            </button>
                            {vehicle.status === 'published' ? (
                              <button 
                                onClick={() => handleUnpublish(vehicle.id)}
                                className="w-10 h-10 rounded-full border border-red-600 text-red-600 dark:text-red-400 hover:bg-red-600/10 transition-colors flex items-center justify-center"
                                title="Remove Listing"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => {
                                  setSelectedVehicleForPublish(vehicle);
                                  setPublishModalOpen(true);
                                }}
                                className="w-10 h-10 rounded-full border border-indigo-600 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/10 transition-colors flex items-center justify-center"
                                title="Publish"
                              >
                                <Upload className="w-4 h-4" />
                              </button>
                            )}
                            </div>
                          <span className={`inline-block px-3 py-1 rounded-full text-base font-medium ${
                            vehicle.status === 'published' 
                              ? 'bg-green-500/20 text-green-600 dark:text-green-400'
                              : 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400'
                          }`}>
                            {vehicle.status === 'published' ? 'Published' : 'Staged'}
                          </span>
                        </div>
                        </div>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>
            </div>
            );
          })()}
        </div>
        </div>
      </main>

      <VinDecoderModal 
        open={vinModalOpen} 
        onOpenChange={setVinModalOpen}
        onVehicleSaved={loadVehicles}
      />

      <Dialog open={docsModalOpen} onOpenChange={setDocsModalOpen}>
        <DialogContent className="sm:max-w-[600px] bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-zinc-200/20 dark:border-zinc-800/20">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              Upload Vehicle Documents
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Photos Upload */}
            <div className="space-y-2">
              <Label htmlFor="photos" className="text-base font-medium">
                Vehicle Photos
              </Label>
              <div className="flex items-center gap-3">
                <Input
                  id="photos"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setPhotoFiles(e.target.files)}
                  className="cursor-pointer"
                />
                <ImageIcon className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Upload multiple photos of your vehicle
              </p>
            </div>

            {/* Carfax Report Link */}
            <div className="space-y-2">
              <Label htmlFor="carfax" className="text-base font-medium">
                Carfax Report Link (Seller Provided)
              </Label>
              <Input
                id="carfax"
                type="url"
                placeholder="https://www.carfax.com/..."
                value={carfaxLink}
                onChange={(e) => setCarfaxLink(e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Paste the link to your Carfax vehicle history report. This link will be labeled as "provided by seller" to buyers.
              </p>
            </div>

            {/* Safety Inspection Upload */}
            <div className="space-y-2">
              <Label htmlFor="inspection" className="text-base font-medium">
                Safety Inspection Document
              </Label>
              <div className="flex items-center gap-3">
                <Input
                  id="inspection"
                  type="file"
                  accept=".pdf,.doc,.docx,image/*"
                  onChange={(e) => setInspectionFile(e.target.files?.[0] || null)}
                  className="cursor-pointer"
                />
                <FileText className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Upload your safety inspection certificate
              </p>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <Button
              variant="outline"
              onClick={() => setDocsModalOpen(false)}
              disabled={uploadingDocs}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveDocs}
              disabled={uploadingDocs}
              className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:opacity-90"
            >
              {uploadingDocs ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Save Documents"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* VIN Details Modal */}
      <Dialog open={vinDetailsModalOpen} onOpenChange={setVinDetailsModalOpen}>
        <DialogContent className="max-w-lg bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border-indigo-500/20">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              Complete VIN Decode
            </DialogTitle>
          </DialogHeader>
          {selectedVehicleForDetails && (
            <div className="space-y-4 mt-4">
              <div className="p-4 rounded-lg bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border border-indigo-500/30">
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">VIN</span>
                    <span className="font-mono text-sm font-semibold">{selectedVehicleForDetails.vin}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Make</span>
                    <span className="font-semibold">{selectedVehicleForDetails.make}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Model</span>
                    <span className="font-semibold">{selectedVehicleForDetails.model}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Year</span>
                    <span className="font-semibold">{selectedVehicleForDetails.year}</span>
                  </div>
                  {selectedVehicleForDetails.trim && (
                    <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                      <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Trim</span>
                      <span className="font-semibold">{selectedVehicleForDetails.trim}</span>
                    </div>
                  )}
                  {selectedVehicleForDetails.transmission && (
                    <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                      <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Transmission</span>
                      <span className="font-semibold">{selectedVehicleForDetails.transmission}</span>
                    </div>
                  )}
                  {selectedVehicleForDetails.drivetrain && (
                    <div className="flex justify-between items-center py-2 border-b border-indigo-500/20">
                      <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Drivetrain</span>
                      <span className="font-semibold">{selectedVehicleForDetails.drivetrain}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Kilometers</span>
                    <span className="font-semibold">{selectedVehicleForDetails.mileage?.toLocaleString()} km</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>



      {/* Image Management Modal */}
      <ImageUploadModal 
        open={imageManagementOpen || imagePreviewOpen}
        onClose={() => {
          setImageManagementOpen(false);
          setImagePreviewOpen(false);
        }}
        listingId={selectedVehicleForImages?.id}
        onUploadComplete={() => {
          loadVehicles();
        }}
      />

      {/* Publish Checklist Modal */}
      <PublishChecklistModal
        open={publishModalOpen}
        onOpenChange={setPublishModalOpen}
        vehicle={selectedVehicleForPublish}
        onPublishSuccess={() => {
          loadVehicles();
        }}
      />

      <Footer />
      <Toaster />
    </div>
  );
}

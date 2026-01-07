'use client';

import { useState, useEffect, useRef, useCallback, CSSProperties } from 'react';
import { Navigation } from '@/components/navigation';
import { ExpandableVinInput } from '@/components/expandable-vin-input';
import { PublishChecklistModal } from '@/components/publish-checklist-modal';
import ImageUploadModal from '@/components/image-upload-modal';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { trimWhiteBorders } from '@/lib/trim-white-borders';
import { Edit2, Check, X, Copy, FileText, Upload, Image as ImageIcon, Loader2, Eye, Images, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { VehicleCard } from '@/components/vehicle-card';
import { useTheme } from 'next-themes';
import { themes } from '@/lib/themes';
import { Footer } from '@/components/footer';

export default function GaragePage() {
  const router = useRouter();
  const { toast } = useToast();
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [editingVehicle, setEditingVehicle] = useState<string | null>(null);
  const [editMileage, setEditMileage] = useState<number>(0);
  const [copiedVin, setCopiedVin] = useState<string | null>(null);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [selectedVehicleForDocs, setSelectedVehicleForDocs] = useState<any>(null);
  const [carfaxLink, setCarfaxLink] = useState('');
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
  const [imageZooms, setImageZooms] = useState<Record<string, number>>({});
  const [savedVehicles, setSavedVehicles] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'my-listings' | 'saved'>('my-listings');



  useEffect(() => {
    setMounted(true);
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadVehicles();
      loadSavedVehicles();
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

  const loadSavedVehicles = async () => {
    const { data, error } = await supabase
      .from("saved_vehicles")
      .select(`
        id,
        created_at,
        listing:listings (
          *,
          vehicle_images (
            id,
            path,
            is_primary,
            sort_order
          ),
          dealers (
            name
          )
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setSavedVehicles(data);
    }
  };

  const handleUnsaveVehicle = async (savedId: string) => {
    const { error } = await supabase
      .from("saved_vehicles")
      .delete()
      .eq("id", savedId);

    if (!error) {
      toast({
        title: "Vehicle removed",
        description: "Vehicle removed from saved vehicles",
      });
      loadSavedVehicles();
    } else {
      toast({
        title: "Error",
        description: "Failed to remove vehicle",
        variant: "destructive",
      });
    }
  };

  // Derived views from unified state
  const stagedVehicles = vehicles.filter(v => v.status === 'staged');
  const publishedVehicles = vehicles.filter(v => v.status === 'published');
  const archivedVehicles = vehicles.filter(v => v.status === 'archived');

  const detectWhiteBorders = useCallback((img: HTMLImageElement): number => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return 1;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    const isWhitePixel = (r: number, g: number, b: number) => {
      return r > 240 && g > 240 && b > 240;
    };

    // Check edges for white pixels
    let topWhite = 0;
    let bottomWhite = 0;
    let leftWhite = 0;
    let rightWhite = 0;

    // Check top edge
    for (let y = 0; y < canvas.height; y++) {
      let whiteCount = 0;
      for (let x = 0; x < canvas.width; x++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.width > 0.8) {
        topWhite++;
      } else {
        break;
      }
    }

    // Check bottom edge
    for (let y = canvas.height - 1; y >= 0; y--) {
      let whiteCount = 0;
      for (let x = 0; x < canvas.width; x++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.width > 0.8) {
        bottomWhite++;
      } else {
        break;
      }
    }

    // Check left edge
    for (let x = 0; x < canvas.width; x++) {
      let whiteCount = 0;
      for (let y = 0; y < canvas.height; y++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.height > 0.8) {
        leftWhite++;
      } else {
        break;
      }
    }

    // Check right edge
    for (let x = canvas.width - 1; x >= 0; x--) {
      let whiteCount = 0;
      for (let y = 0; y < canvas.height; y++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.height > 0.8) {
        rightWhite++;
      } else {
        break;
      }
    }

    // Calculate zoom needed to hide white borders
    const maxVerticalBorder = Math.max(topWhite, bottomWhite);
    const maxHorizontalBorder = Math.max(leftWhite, rightWhite);

    if (maxVerticalBorder === 0 && maxHorizontalBorder === 0) {
      return 1;
    }

    const verticalZoom = canvas.height / (canvas.height - maxVerticalBorder * 2);
    const horizontalZoom = canvas.width / (canvas.width - maxHorizontalBorder * 2);
    
    const requiredZoom = Math.max(verticalZoom, horizontalZoom);
    
    // Cap zoom at reasonable level to avoid over-zooming
    return Math.min(requiredZoom, 1.5);
  }, []);

  const handleImageLoad = useCallback((vehicleId: string, imageUrl: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    img.onload = () => {
      const zoom = detectWhiteBorders(img);
      setImageZooms(prev => ({ ...prev, [vehicleId]: zoom }));
    };
  }, [detectWhiteBorders]);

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
    try {
      await navigator.clipboard.writeText(vin);
      setCopiedVin(vin);
      setTimeout(() => setCopiedVin(null), 2000);
      toast({
        title: "VIN Copied",
        description: "VIN copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy VIN to clipboard",
        variant: "destructive",
      });
    }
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
          
          // Trim white borders before upload
          let processedFile = file;
          try {
            processedFile = await trimWhiteBorders(file);
          } catch (error) {
            console.warn('Failed to trim borders for', file.name, error);
            // Continue with original file if trimming fails
          }
          
          const fileExt = processedFile.name.split('.').pop();
          const fileName = `${crypto.randomUUID()}.${fileExt}`;
          const filePath = `listings/${listingId}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('vehicle-images')
            .upload(filePath, processedFile, {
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

  if (loading || !mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  return (
    <div className="min-h-screen" style={{ backgroundColor: currentTheme.bg.primary }}>
      <Navigation />
      
      <main>
        <div className="mt-20 px-4 pb-8">
          <div className="max-w-7xl mx-auto pt-8">
        {/* View Mode Toggle */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex gap-4">
            {/* View Mode Buttons */}
            <div className="flex gap-2 p-2 rounded-xl" style={{ backgroundColor: currentTheme.bg.secondary }}>
              <button
                onClick={() => setViewMode('my-listings')}
                className={`flex-1 px-6 py-2 rounded-lg transition-all duration-200 hover:scale-105 font-medium whitespace-nowrap ${
                  viewMode === 'my-listings' ? 'shadow-sm' : ''
                }`}
                style={{
                  backgroundColor: viewMode === 'my-listings' ? currentTheme.bg.card : 'transparent',
                  color: viewMode === 'my-listings' ? currentTheme.text.brand : currentTheme.text.secondary,
                }}
              >
                My Listings
              </button>
              <button
                onClick={() => setViewMode('saved')}
                className={`flex-1 px-6 py-2 rounded-lg transition-all duration-200 hover:scale-105 font-medium whitespace-nowrap ${
                  viewMode === 'saved' ? 'shadow-sm' : ''
                }`}
                style={{
                  backgroundColor: viewMode === 'saved' ? currentTheme.bg.card : 'transparent',
                  color: viewMode === 'saved' ? currentTheme.text.brand : currentTheme.text.secondary,
                }}
              >
                Saved Vehicles
              </button>
            </div>

          {/* Status Filter Dropdown - Only show for my-listings */}
          </div>
            <ExpandableVinInput onVehicleSaved={loadVehicles} />
        </div>

        {/* Vehicle Grid */}
        <div className="mt-8 fade-up">
          {viewMode === 'my-listings' ? (
          (() => {
            let filteredVehicles = vehicles;

            const statusDescription = "All your vehicle listings";

            return (
              <div>
                <p style={{ color: currentTheme.text.secondary }} className="mb-6">{statusDescription}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredVehicles.length === 0 ? (
                    <p style={{ color: currentTheme.text.secondary }} className="col-span-full text-center py-12">
                      No vehicles found
                    </p>
                  ) : (
                    filteredVehicles.map((vehicle) => {
                    const primaryImage = vehicle.vehicle_images?.find((img: any) => img.is_primary) || vehicle.vehicle_images?.[0];
                    const imageUrl = primaryImage 
                      ? supabase.storage.from('vehicle-images').getPublicUrl(primaryImage.path).data.publicUrl
                      : null;
                    const imageZoom = imageZooms[vehicle.id] || 1;

                    return (
                    <div
                      key={vehicle.id}
                      className="rounded-xl backdrop-blur-xl overflow-hidden transition-all duration-300 border hover:border-red-500"
                      style={{
                        backgroundColor: currentTheme.bg.card,
                        borderColor: hoveredVehicle === vehicle.id ? currentTheme.border.accent : currentTheme.border.default,
                      }}
                      onMouseEnter={() => setHoveredVehicle(vehicle.id)}
                      onMouseLeave={() => setHoveredVehicle(null)}
                    >
                      {/* Image Preview Section */}
                      <div 
                        className="image-preview w-full h-64 relative cursor-pointer hover:opacity-90 transition-opacity group overflow-hidden"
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
                        {imageUrl && (
                          <img
                            src={imageUrl}
                            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                            className="w-full h-full object-cover"
                            style={{
                              transform: `scale(${imageZoom})`,
                              transition: 'transform 0.3s ease'
                            }}
                            onLoad={(e) => handleImageLoad(vehicle.id, imageUrl)}
                          />
                        )}
                        {!imageUrl && (
                          <div 
                            className="absolute inset-0 bg-zinc-800"
                          />
                        )}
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
                        <h3 className="text-base font-semibold" style={{ color: currentTheme.text.primary }}>
                          {vehicle.year} {vehicle.make} {vehicle.model}
                        </h3>
                        {vehicle.trim && (
                          <p className="text-base font-light" style={{ color: currentTheme.text.secondary }}>{vehicle.trim}</p>
                        )}
                        <div className="space-y-2 text-base font-light">
                          <div className="flex justify-between items-center">
                            <span style={{ color: currentTheme.text.secondary }}>VIN:</span>
                            <div className="flex items-center gap-2">
                              <span style={{ color: currentTheme.text.primary }}>{vehicle.vin}</span>
                              <button
                                onClick={() => handleCopyVin(vehicle.vin)}
                                className="p-1 rounded transition-colors"
                                style={{ color: currentTheme.icon.primary }}
                                title="Copy VIN"
                              >
                                {copiedVin === vehicle.vin ? (
                                  <Check className="w-4 h-4 text-green-600" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>
                          <div className="flex justify-between">
                            <span style={{ color: currentTheme.text.secondary }}>Kilometers:</span>
                            {editingVehicle === vehicle.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  value={editMileage}
                                  onChange={(e) => setEditMileage(parseInt(e.target.value))}
                                  className="w-24 px-2 py-1 rounded-md border text-base"
                                  style={{
                                    backgroundColor: currentTheme.bg.secondary,
                                    borderColor: currentTheme.border.default,
                                    color: currentTheme.text.primary,
                                  }}
                                />
                                <button
                                  onClick={() => handleUpdateMileage(vehicle.id)}
                                  className="p-1 rounded transition-colors"
                                >
                                  <Check className="w-4 h-4 text-green-600" />
                                </button>
                                <button
                                  onClick={() => setEditingVehicle(null)}
                                  className="p-1 rounded transition-colors"
                                >
                                  <X className="w-4 h-4 text-red-600" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span style={{ color: currentTheme.text.primary }}>{vehicle.mileage?.toLocaleString()} km</span>
                                <button
                                  onClick={() => {
                                    setEditingVehicle(vehicle.id);
                                    setEditMileage(vehicle.mileage || 0);
                                  }}
                                  className="p-1 rounded transition-colors"
                                  style={{ color: currentTheme.icon.primary }}
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                          {vehicle.transmission && (
                            <div className="flex justify-between">
                              <span style={{ color: currentTheme.text.secondary }}>Transmission:</span>
                              <span style={{ color: currentTheme.text.primary }}>{vehicle.transmission.charAt(0).toUpperCase() + vehicle.transmission.slice(1)}</span>
                            </div>
                          )}
                          {vehicle.drivetrain && (
                            <div className="flex justify-between">
                              <span style={{ color: currentTheme.text.secondary }}>Drivetrain:</span>
                              <span style={{ color: currentTheme.text.primary }}>{vehicle.drivetrain.toUpperCase()}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center">
                            <span style={{ color: currentTheme.text.secondary }}>Condition:</span>
                            <span 
                              className="px-2 py-0.5 rounded-full text-xs font-light"
                              style={{
                                backgroundColor: vehicle.condition === 'new' 
                                  ? 'rgba(59, 130, 246, 0.2)'
                                  : vehicle.condition === 'cpo'
                                  ? 'rgba(168, 85, 247, 0.2)'
                                  : currentTheme.badge.inactive,
                                color: vehicle.condition === 'new'
                                  ? 'rgb(59, 130, 246)'
                                  : vehicle.condition === 'cpo'
                                  ? 'rgb(168, 85, 247)'
                                  : currentTheme.text.secondary,
                              }}
                            >
                              {vehicle.condition === 'new' ? 'New' : vehicle.condition === 'cpo' ? 'CPO' : 'Used'}
                            </span>
                          </div>
                        </div>
                        <div className="pt-4 flex gap-2.5 justify-between items-center">
                            <div className="flex gap-2.5">
                            <button 
                              onClick={() => handleOpenDocs(vehicle)}
                              className="w-10 h-10 rounded-full flex items-center justify-center transition-opacity"
                              style={{
                                backgroundColor: currentTheme.badge.bg,
                                color: currentTheme.badge.text,
                              }}
                              title="Docs"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => {
                                setSelectedVehicleForImages(vehicle);
                                setImageManagementOpen(true);
                              }}
                              className="w-10 h-10 rounded-full border flex items-center justify-center transition-colors"
                              style={{
                                borderColor: currentTheme.border.accent,
                                color: currentTheme.icon.primary,
                              }}
                              title="Images"
                            >
                              <Images className="w-4 h-4" />
                            </button>
                            {vehicle.status === 'published' ? (
                              <button 
                                onClick={() => handleUnpublish(vehicle.id)}
                                className="w-10 h-10 rounded-full border flex items-center justify-center transition-colors"
                                style={{
                                  borderColor: 'rgb(220, 38, 38)',
                                  color: 'rgb(220, 38, 38)',
                                }}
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
                                className="w-10 h-10 rounded-full border flex items-center justify-center transition-colors"
                                style={{
                                  borderColor: currentTheme.border.accent,
                                  color: currentTheme.icon.primary,
                                }}
                                title="Publish"
                              >
                                <Upload className="w-4 h-4" />
                              </button>
                            )}
                            </div>
                          <span 
                            className="inline-block px-3 py-1 rounded-full text-base font-light"
                            style={{
                              backgroundColor: vehicle.status === 'published' 
                                ? 'rgba(34, 197, 94, 0.2)'
                                : 'rgba(234, 179, 8, 0.2)',
                              color: vehicle.status === 'published'
                                ? (theme === 'dark' ? 'rgb(74, 222, 128)' : 'rgb(22, 163, 74)')
                                : (theme === 'dark' ? 'rgb(250, 204, 21)' : 'rgb(161, 98, 7)'),
                            }}
                          >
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
          })()) : (
            /* Saved Vehicles View */
            <div>
              <p className="text-muted-foreground mb-6">Vehicles you've saved from the marketplace</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedVehicles.length === 0 ? (
                  <p className="text-muted-foreground col-span-full text-center py-12">
                    No saved vehicles yet. Browse the marketplace to save vehicles.
                  </p>
                ) : (
                  savedVehicles.map((saved: any, index: number) => {
                    const vehicle = saved.listing;
                    if (!vehicle) return null;
                    
                    const primaryImage = vehicle.vehicle_images?.find((img: any) => img.is_primary) || vehicle.vehicle_images?.[0];
                    const imageUrl = primaryImage 
                      ? supabase.storage.from('vehicle-images').getPublicUrl(primaryImage.path).data.publicUrl
                      : null;

                    // Map to VehicleCard format
                    const vehicleCardData = {
                      id: vehicle.id,
                      make: vehicle.make,
                      model: vehicle.model,
                      year: vehicle.year,
                      price: vehicle.price,
                      image: imageUrl || '',
                      images: vehicle.vehicle_images?.map((img: any) => 
                        supabase.storage.from('vehicle-images').getPublicUrl(img.path).data.publicUrl
                      ) || [],
                      mileage: vehicle.mileage,
                      transmission: vehicle.transmission,
                      drivetrain: vehicle.drivetrain,
                      fuelType: vehicle.fuel_type,
                      condition: vehicle.condition,
                      sellerType: vehicle.seller_type,
                      dealerName: vehicle.dealers?.name || null,
                      trim: vehicle.trim,
                      saved: true,
                      city: vehicle.city,
                      province: vehicle.province,
                      created_at: vehicle.created_at,
                      owner_count: vehicle.owner_count,
                      accident_free: vehicle.accident_free,
                    };

                    return (
                      <VehicleCard 
                        key={saved.id} 
                        vehicle={vehicleCardData}
                        index={index}
                        showTrashIcon={true}
                      />
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
        </div>
        </div>
      </main>

      <Dialog open={docsModalOpen} onOpenChange={setDocsModalOpen}>
        <DialogContent 
          className="sm:max-w-[600px] border"
          style={{
            backgroundColor: currentTheme.bg.card,
            borderColor: currentTheme.border.default,
          }}
        >
          <DialogHeader>
            <DialogTitle 
              className="text-2xl font-bold"
              style={{ color: currentTheme.text.brand }}
            >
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
              className="bg-red-500/60 text-white hover:opacity-80"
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

      <Dialog open={vinDetailsModalOpen} onOpenChange={setVinDetailsModalOpen}>
        <DialogContent 
          className="max-w-lg border"
          style={{
            backgroundColor: currentTheme.bg.card,
            borderColor: currentTheme.border.default,
          }}
        >
          <DialogHeader>
            <DialogTitle 
              className="text-2xl font-bold"
              style={{ color: currentTheme.text.brand }}
            >
              Complete VIN Decode
            </DialogTitle>
          </DialogHeader>
          {selectedVehicleForDetails && (
            <div className="space-y-4 mt-4">
              <div 
                className="p-4 rounded-lg border"
                style={{
                  backgroundColor: 'rgba(220, 38, 38, 0.1)',
                  borderColor: 'rgba(220, 38, 38, 0.3)',
                }}
              >
                <div className="space-y-3">
                  <div 
                    className="flex justify-between items-center py-2 border-b"
                    style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                  >
                    <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>VIN</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.vin}</span>
                  </div>
                  <div 
                    className="flex justify-between items-center py-2 border-b"
                    style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                  >
                    <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Make</span>
                    <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.make}</span>
                  </div>
                  <div 
                    className="flex justify-between items-center py-2 border-b"
                    style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                  >
                    <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Model</span>
                    <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.model}</span>
                  </div>
                  <div 
                    className="flex justify-between items-center py-2 border-b"
                    style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                  >
                    <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Year</span>
                    <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.year}</span>
                  </div>
                  {selectedVehicleForDetails.trim && (
                    <div 
                      className="flex justify-between items-center py-2 border-b"
                      style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                    >
                      <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Trim</span>
                      <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.trim}</span>
                    </div>
                  )}
                  {selectedVehicleForDetails.transmission && (
                    <div 
                      className="flex justify-between items-center py-2 border-b"
                      style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                    >
                      <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Transmission</span>
                      <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.transmission.charAt(0).toUpperCase() + selectedVehicleForDetails.transmission.slice(1)}</span>
                    </div>
                  )}
                  {selectedVehicleForDetails.drivetrain && (
                    <div 
                      className="flex justify-between items-center py-2 border-b"
                      style={{ borderColor: 'rgba(220, 38, 38, 0.2)' }}
                    >
                      <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Drivetrain</span>
                      <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.drivetrain.toUpperCase()}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm font-medium" style={{ color: currentTheme.text.secondary }}>Kilometers</span>
                    <span className="font-semibold" style={{ color: currentTheme.text.primary }}>{selectedVehicleForDetails.mileage?.toLocaleString()} km</span>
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

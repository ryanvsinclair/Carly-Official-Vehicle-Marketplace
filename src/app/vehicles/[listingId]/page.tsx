'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, Calendar, MapPin, Gauge, Fuel, Settings, ArrowLeft, Heart, Share2, CheckCircle2, Car, Shield, User, ChevronLeft, ChevronRight, Cog, Palette, Drivetrain, Eye, Bookmark, Clock } from 'lucide-react';
import { Navigation } from '@/components/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Database } from '@/types/supabase';
import { getVehicleTags } from '@/lib/vehicle-tags';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import ImageGalleryModal from '@/components/image-gallery-modal';
import { themes } from '@/lib/themes';
import { useTheme } from 'next-themes';
import { recordListingView } from '@/lib/listing-views';
import { Footer } from '@/components/footer';

type Listing = Database['public']['Tables']['listings']['Row'];
type Dealer = Database['public']['Tables']['dealers']['Row'];

interface VehicleDetailsPageProps {
  params: {
    listingId: string;
  };
}

// Single source of truth for navbar height
const NAVBAR_HEIGHT = 96;

// Helper function for title case formatting
function formatTitleCase(value?: string | null): string {
  if (!value) return 'N/A';
  return value.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
}

export default function VehicleDetailsPage({ params }: VehicleDetailsPageProps) {
  const router = useRouter();
  const { theme: currentTheme } = useTheme();
  const activeTheme = currentTheme === 'dark' ? themes.dark : themes.light;
  const [listing, setListing] = useState<Listing | null>(null);
  const [dealer, setDealer] = useState<Dealer | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingState, setSavingState] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHoveringButton, setIsHoveringButton] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchListingDetails() {
      try {
        const { data, error } = await supabase
          .from('listings')
          .select('*')
          .eq('id', params.listingId)
          .single();

        if (error) throw error;
        if (cancelled) return;
        
        setListing(data);

        // Fetch dealer info if seller_type is dealer
        if (data.seller_type === 'dealer' && data.dealer_id) {
          const { data: dealerData } = await supabase
            .from('dealers')
            .select('*')
            .eq('id', data.dealer_id)
            .single();
          
          if (cancelled) return;
          if (dealerData) setDealer(dealerData);
        }

        // Fetch images from vehicle_images table
        const { data: vehicleImages } = await supabase
          .from('vehicle_images')
          .select('path')
          .eq('listing_id', params.listingId)
          .order('sort_order', { ascending: true });

        if (cancelled) return;
        
        if (vehicleImages && vehicleImages.length > 0) {
          const imageUrls = vehicleImages.map(img => 
            supabase.storage.from('vehicle-images').getPublicUrl(img.path).data.publicUrl
          );
          setImages(imageUrls);
        }

        // Check if vehicle is saved by current user
        const { data: { user } } = await supabase.auth.getUser();
        if (cancelled) return;
        
        if (user) {
          const { data: savedVehicle } = await supabase
            .from('saved_vehicles')
            .select('id')
            .eq('user_id', user.id)
            .eq('listing_id', params.listingId)
            .single();
          
          if (cancelled) return;
          setSaved(!!savedVehicle);
          
          recordListingView(params.listingId, user.id);
        } else {
          recordListingView(params.listingId);
        }
      } catch (error) {
        console.error('Error fetching listing:', error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchListingDetails();

    return () => {
      cancelled = true;
    };
  }, [params.listingId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Listing not found</p>
      </div>
    );
  }

  const formatBrand = (brand: string) => {
    return brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
  };

  // Create title without trim
  const vehicleTitle = `${listing.year} ${formatBrand(listing.make)} ${listing.model}`;
  
  // Extract trim as separate value
  const vehicleTrim = listing.trim || null;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (savingState) return;

    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      alert("Please sign in to save vehicles");
      return;
    }

    setSavingState(true);
    const previousSavedState = saved;
    setSaved(!saved);
    
    if (listing) {
      setListing({
        ...listing,
        saves_count: saved ? (listing.saves_count || 1) - 1 : (listing.saves_count || 0) + 1
      });
    }

    try {
      if (previousSavedState) {
        const { error } = await supabase
          .from("saved_vehicles")
          .delete()
          .eq("user_id", user.id)
          .eq("listing_id", params.listingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("saved_vehicles")
          .insert({
            user_id: user.id,
            listing_id: params.listingId,
          });

        if (error) throw error;
      }
    } catch (error) {
      console.error("Error saving vehicle:", error);
      setSaved(previousSavedState);
      
      if (listing) {
        setListing({
          ...listing,
          saves_count: listing.saves_count || 0
        });
      }
      
      alert("Failed to save vehicle");
    } finally {
      setSavingState(false);
    }
  };

  const handleRequestAppointment = async () => {
    if (!listing) {
      alert("Listing not loaded");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert("Please sign in to request an appointment");
      return;
    }

    if (listing.user_id === user.id) {
      alert("You cannot request an appointment for your own listing");
      return;
    }

    const { data: isDealer } = await supabase
      .from('dealers')
      .select('id')
      .eq('inbox_profile_id', user.id)
      .single();

    if (isDealer) {
      alert("Dealers cannot request appointments");
      return;
    }

    const { data: dealerData, error: dealerError } = await supabase
      .from('dealers')
      .select('id, inbox_profile_id')
      .eq('id', listing.user_id)
      .single();

    if (dealerError || !dealerData?.inbox_profile_id) {
      alert("This listing cannot accept appointments");
      return;
    }

    const { data: appointmentId, error } = await supabase.rpc('create_appointment_with_steps', {
      p_consumer_profile_id: user.id,
      p_dealer_profile_id: dealerData.inbox_profile_id,
      p_dealer_id: dealerData.id,
      p_listing_id: listing.id
    });

    if (error) {
      console.error('Error creating appointment:', error);
      alert("Failed to create appointment");
      return;
    }

    router.push('/appointments');
  };

  const handleMessageSeller = async () => {
    if (!listing) {
      alert("Listing not loaded");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      alert("Please sign in to message sellers");
      return;
    }

    const sellerProfileId = listing.user_id;

    if (sellerProfileId === user.id) {
      alert("You cannot message yourself");
      return;
    }

    const { data: conversationId, error } = await supabase.rpc('get_or_create_conversation', {
      p_buyer_profile_id: user.id,
      p_seller_profile_id: sellerProfileId,
      p_listing_id: listing.id,
      p_dealer_id: null
    });

    if (error) {
      console.error('Error creating conversation:', error);
      alert("Failed to start conversation");
      return;
    }

    router.push('/messages');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: activeTheme.bg.primary }}>
      <Navigation />
      
      <main className="flex-1 relative" style={{ paddingTop: NAVBAR_HEIGHT }}>
          {/* Content Container */}
          <div className="max-w-7xl mx-auto px-6 lg:px-12 py-8">
            {/* Back Navigation */}
            <div className="mb-6">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/explore')}
                className="flex items-center gap-2 hover:bg-transparent hover:text-foreground"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Explore</span>
              </Button>
            </div>

            {/* Main Grid Layout - 2 Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column - Vehicle Image & Info (8/12 width) */}
              <div className="lg:col-span-8 space-y-8">
                {/* Vehicle Cover Image with Curved Container */}
                <div 
                  className="relative rounded-3xl overflow-hidden cursor-pointer group"
                  onClick={() => setGalleryOpen(true)}
                  style={{ 
                    backgroundColor: activeTheme.bg.card,
                    aspectRatio: '16/9'
                  }}
                >
                  {images && images.length > 0 ? (
                    <>
                      <img
                        src={images[currentImageIndex]}
                        alt={vehicleTitle}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      
                      {/* Hover Text Overlay with Blur */}
                      <div className={cn(
                        "absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm transition-opacity duration-300 z-10 pointer-events-none",
                        isHoveringButton ? "opacity-0" : "opacity-0 group-hover:opacity-100"
                      )}>
                        <span className="text-white text-sm font-medium tracking-wide">
                          View Photos
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ color: activeTheme.text.secondary }}>
                      <Car className="w-24 h-24 opacity-20" />
                    </div>
                  )}
                  
                  {/* Navigation Buttons */}
                  {images && images.length > 1 && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex((prev) => 
                            prev === 0 ? images.length - 1 : prev - 1
                          );
                        }}
                        onMouseEnter={() => setIsHoveringButton(true)}
                        onMouseLeave={() => setIsHoveringButton(false)}
                        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 z-20"
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex((prev) => 
                            prev === images.length - 1 ? 0 : prev + 1
                          );
                        }}
                        onMouseEnter={() => setIsHoveringButton(true)}
                        onMouseLeave={() => setIsHoveringButton(false)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 z-20"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                    </>
                  )}
                  
                  {/* Image Counter Badge */}
                  {images && images.length > 1 && (
                    <div className="absolute bottom-4 right-4 px-4 py-2 rounded-full bg-black/60 backdrop-blur-sm text-white text-sm font-medium z-20">
                      {currentImageIndex + 1} / {images.length}
                    </div>
                  )}
                </div>

                {/* Vehicle Information */}
                {/* Header Section */}
                <div className="space-y-4">
                  {/* Smart Tags */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {getVehicleTags(listing).map((tag) => (
                      <span
                        key={tag.id}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-help",
                          tag.category === 'price' && tag.id === 'great-price' && "bg-emerald-500/95 text-white",
                          tag.category === 'price' && tag.id === 'fair-price' && "bg-blue-500/95 text-white",
                          tag.category === 'price' && tag.id === 'above-market' && "bg-orange-500/95 text-white",
                          tag.category === 'mileage' && tag.id === 'low-km' && "bg-green-500/95 text-white",
                          tag.category === 'mileage' && tag.id === 'high-km' && "bg-amber-500/95 text-white",
                          tag.category === 'freshness' && tag.id === 'new-arrival' && "bg-yellow-500/95 text-white",
                          tag.category === 'freshness' && tag.id === 'long-listed' && "bg-slate-500/95 text-white",
                          tag.category === 'powertrain' && "bg-red-500/95 text-white",
                          tag.category === 'ownership' && "bg-cyan-500/95 text-white"
                        )}
                        title={tag.reason}
                      >
                        {tag.label}
                      </span>
                    ))}
                  </div>

                  {/* Title with Actions */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h1 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight mb-2 text-black dark:text-white">
                        {vehicleTitle}
                      </h1>
                      {vehicleTrim && (
                        <p className="text-lg md:text-xl font-light text-zinc-600 dark:text-zinc-400">
                          {vehicleTrim}
                        </p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="rounded-lg hover:bg-transparent"
                        onClick={handleSave}
                        disabled={savingState}
                      >
                        <Heart className={cn("w-5 h-5", saved && "fill-current text-red-500")} />
                      </Button>
                      <Button variant="outline" size="icon" className="rounded-lg">
                        <Share2 className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>

                  {/* Price */}
                  <p className="text-4xl md:text-5xl font-light" style={{ color: activeTheme.text.primary }}>
                    ${listing.price?.toLocaleString() || 'N/A'}
                  </p>
                </div>

              {/* Description */}
              {listing.description && (
                <div>
                  <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-red-500 to-yellow-500 bg-clip-text text-transparent">
                    Description
                  </h2>
                  <p className="leading-relaxed" style={{ color: activeTheme.text.secondary }}>
                    {listing.description}
                  </p>
                </div>
              )}

              {/* Overview Section */}
              <div>
                <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-red-500 to-yellow-500 bg-clip-text text-transparent">
                  Overview
                </h2>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {/* Mileage */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Gauge className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Kilometers</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.mileage?.toLocaleString() || 'N/A'} km
                      </p>
                    </div>
                  </div>

                  {/* Year */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Calendar className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Year</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>{listing.year || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Transmission */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Settings className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Transmission</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.transmission_description || listing.transmission || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Fuel Type */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Fuel className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Fuel Type</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>{listing.fuel_type || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Body Type */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Car className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Body Type</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>{listing.body_type || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <MapPin className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Location</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.city && listing.province 
                          ? `${listing.city}, ${listing.province}`
                          : listing.postal_code || 'Location not specified'}
                      </p>
                    </div>
                  </div>

                  {/* Engine */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Cog className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Engine</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.engine || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Color */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Palette className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Color</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.color || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Drivetrain */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <Settings className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Drivetrain</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {formatTitleCase(listing.drivetrain)}
                      </p>
                    </div>
                  </div>

                  {/* Condition */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <CheckCircle2 className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Condition</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.condition || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* VIN */}
                  {listing.vin && (
                    <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                      <Shield className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                      <div>
                        <p className="text-xs" style={{ color: activeTheme.text.secondary }}>VIN</p>
                        <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                          {listing.vin}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Status */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                    <User className="w-5 h-5" style={{ color: activeTheme.text.secondary }} />
                    <div>
                      <p className="text-xs" style={{ color: activeTheme.text.secondary }}>Status</p>
                      <p className="text-sm font-medium" style={{ color: activeTheme.text.primary }}>
                        {listing.status || 'Available'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Factory Warranty */}
                <div className="mt-6 flex items-center gap-2 text-sm px-4 py-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-400">Factory warranty available</span>
                  <span className="text-muted-foreground">• Estimated</span>
                </div>
              </div>

              {/* Description */}
              {listing.description && (
                <div>
                  <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-red-500 to-yellow-500 bg-clip-text text-transparent">
                    Description
                  </h2>
                  <p className="leading-relaxed" style={{ color: activeTheme.text.secondary }}>
                    {listing.description}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column - Seller Information (4/12 width) */}
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-32 space-y-6">
                {/* Seller Card */}
                <div className="rounded-xl border p-6 space-y-4 backdrop-blur-sm" style={{ backgroundColor: activeTheme.bg.card, borderColor: activeTheme.border.default }}>
                  {listing.seller_type === 'dealer' && dealer ? (
                    // Dealer Seller Card
                    <>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-yellow-500 flex items-center justify-center">
                          <span className="text-lg font-semibold text-white">
                            {dealer.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold" style={{ color: activeTheme.text.primary }}>{dealer.name}</p>
                            {dealer.verified && <Shield className="w-4 h-4" style={{ color: activeTheme.icon.primary }} />}
                          </div>
                          {dealer.rating && (
                            <div className="flex items-center gap-1 text-sm" style={{ color: activeTheme.text.secondary }}>
                              <span className="text-yellow-400">
                                {'★'.repeat(Math.round(dealer.rating))}
                              </span>
                              <span>(Reviews)</span>
                            </div>
                          )}
                          {dealer.rating && (
                            <div className="text-xs mt-1" style={{ color: activeTheme.text.brand }}>Carly {dealer.rating}</div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    // Private Seller Card
                    <>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                          <User className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold" style={{ color: activeTheme.text.primary }}>Private Seller</p>
                          <p className="text-sm" style={{ color: activeTheme.text.secondary }}>Individual Seller</p>
                        </div>
                      </div>
                    </>
                  )}
                  
                  <div className="space-y-3">
                    <Button
                      onClick={handleMessageSeller}
                      className="w-full rounded-xl h-12"
                      style={{ 
                        backgroundColor: activeTheme.badge.bg, 
                        color: activeTheme.badge.text 
                      }}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Message Seller
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      className="w-full rounded-xl h-12 hover:bg-transparent"
                      style={{ 
                        borderColor: activeTheme.border.default,
                        color: activeTheme.text.primary
                      }}
                      onClick={handleRequestAppointment}
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Request Appointment
                    </Button>
                  </div>
                  
                  {listing.seller_type === 'consumer' && (
                    <p className="text-xs text-center" style={{ color: activeTheme.text.secondary }}>
                      Private sellers are verified through identity checks
                    </p>
                  )}
                  
                  {listing.seller_type === 'dealer' && (
                    <p className="text-xs text-center" style={{ color: activeTheme.text.secondary }}>
                      <span className="hover:underline cursor-pointer" style={{ color: activeTheme.text.brand }}>Sign in</span> to save and message sellers
                    </p>
                  )}
                </div>

                {/* Stats */}
                {((listing.views_count && listing.views_count >= 1) || (listing.saves_count && listing.saves_count >= 1)) && (
                  <div className="text-sm text-center space-y-1 p-4 rounded-xl" style={{ backgroundColor: activeTheme.bg.secondary, color: activeTheme.text.secondary }}>
                    <div className="flex items-center justify-center gap-3">
                      {listing.views_count && listing.views_count >= 1 && (
                        <div className="flex items-center gap-1.5">
                          <Eye className="w-4 h-4" />
                          <span>{listing.views_count} {listing.views_count === 1 ? 'view' : 'views'}</span>
                        </div>
                      )}
                      {listing.saves_count && listing.saves_count >= 1 && (
                        <div className="flex items-center gap-1.5">
                          <Bookmark className="w-4 h-4" />
                          <span>{listing.saves_count} {listing.saves_count === 1 ? 'save' : 'saves'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Timestamps */}
                <div className="text-xs space-y-2 p-4 rounded-xl" style={{ backgroundColor: activeTheme.bg.secondary, color: activeTheme.text.tertiary }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Listed</span>
                    </div>
                    <span>{new Date(listing.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  {listing.updated_at && listing.updated_at !== listing.created_at && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Updated</span>
                      </div>
                      <span>{new Date(listing.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <ImageGalleryModal
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        images={images}
        vehicleTitle={vehicleTitle}
      />
      
      <Footer />
    </div>
  );
}

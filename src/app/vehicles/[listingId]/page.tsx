'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, Calendar, MapPin, Gauge, Fuel, Settings, ArrowLeft, Heart, Share2, CheckCircle2, Car, Shield, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { Navigation } from '@/components/navigation';
import { Footer } from '@/components/footer';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Database } from '@/types/supabase';
import { getVehicleTags } from '@/lib/vehicle-tags';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import ImageGalleryModal from '@/components/image-gallery-modal';
import { themes } from '@/lib/themes';
import { useTheme } from 'next-themes';

type Listing = Database['public']['Tables']['listings']['Row'];
type Dealer = Database['public']['Tables']['dealers']['Row'];

interface VehicleDetailsPageProps {
  params: {
    listingId: string;
  };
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

  useEffect(() => {
    async function fetchListingDetails() {
      try {
        const { data, error } = await supabase
          .from('listings')
          .select('*')
          .eq('id', params.listingId)
          .single();

        if (error) throw error;
        setListing(data);

        // Fetch dealer info if seller_type is dealer
        if (data.seller_type === 'dealer' && data.dealer_id) {
          const { data: dealerData } = await supabase
            .from('dealers')
            .select('*')
            .eq('id', data.dealer_id)
            .single();
          
          if (dealerData) setDealer(dealerData);
        }

        // Fetch images from vehicle_images table
        const { data: vehicleImages } = await supabase
          .from('vehicle_images')
          .select('path')
          .eq('listing_id', params.listingId)
          .order('sort_order', { ascending: true });

        if (vehicleImages && vehicleImages.length > 0) {
          const imageUrls = vehicleImages.map(img => 
            supabase.storage.from('vehicle-images').getPublicUrl(img.path).data.publicUrl
          );
          setImages(imageUrls);
        }

        // Check if vehicle is saved by current user
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: savedVehicle } = await supabase
            .from('saved_vehicles')
            .select('id')
            .eq('user_id', user.id)
            .eq('listing_id', params.listingId)
            .single();
          
          setSaved(!!savedVehicle);
        }
      } catch (error) {
        console.error('Error fetching listing:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchListingDetails();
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

  const vehicleTitle = listing.title || `${listing.year} ${listing.make} ${listing.model}`;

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

    try {
      if (saved) {
        const { error } = await supabase
          .from("saved_vehicles")
          .delete()
          .eq("user_id", user.id)
          .eq("listing_id", params.listingId);

        if (error) throw error;

        setSaved(false);
      } else {
        // Add to saved vehicles
        const { error } = await supabase
          .from("saved_vehicles")
          .insert({
            user_id: user.id,
            listing_id: params.listingId,
          });

        if (error) throw error;

        setSaved(true);
      }
    } catch (error) {
      console.error("Error saving vehicle:", error);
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
      
      <main className="flex-1 relative pt-24">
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
                    <img
                      src={images[0]}
                      alt={vehicleTitle}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ color: activeTheme.text.secondary }}>
                      <Car className="w-24 h-24 opacity-20" />
                    </div>
                  )}
                  
                  {/* Image Counter Badge */}
                  {images && images.length > 1 && (
                    <div className="absolute bottom-4 right-4 px-4 py-2 rounded-full bg-black/60 backdrop-blur-sm text-white text-sm font-medium">
                      1 / {images.length}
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
                      <h1 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight mb-4 text-black dark:text-white">
                        {vehicleTitle}
                      </h1>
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
                      <p className="text-sm font-medium capitalize" style={{ color: activeTheme.text.primary }}>{listing.body_type || 'N/A'}</p>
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
                  <h2 className="text-2xl font-light mb-4 bg-gradient-to-r from-red-500 to-yellow-500 bg-clip-text text-transparent">
                    Description
                  </h2>
                  <p className="leading-relaxed" style={{ color: activeTheme.text.secondary }}>
                    {listing.description}
                  </p>
                </div>
              )}

              {/* Features */}
              <div>
                <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-red-500 to-yellow-500 bg-clip-text text-transparent">
                  Features
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: activeTheme.text.brand }} />
                    <span className="text-sm" style={{ color: activeTheme.text.primary }}>M xDrive</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: activeTheme.text.brand }} />
                    <span className="text-sm" style={{ color: activeTheme.text.primary }}>Carbon Fiber Roof</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: activeTheme.text.brand }} />
                    <span className="text-sm" style={{ color: activeTheme.text.primary }}>Harman Kardon</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: activeTheme.text.brand }} />
                    <span className="text-sm" style={{ color: activeTheme.text.primary }}>Adaptive M Suspension</span>
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              <div>
                <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-red-500 to-yellow-500 bg-clip-text text-transparent">
                  Additional Details
                </h2>
                <div className="grid grid-cols-2 gap-6 text-sm">
                  <div>
                    <p className="mb-1" style={{ color: activeTheme.text.secondary }}>Exterior Color</p>
                    <p className="font-medium" style={{ color: activeTheme.text.primary }}>{listing.color || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="mb-1" style={{ color: activeTheme.text.secondary }}>Interior Color</p>
                    <p className="font-medium" style={{ color: activeTheme.text.primary }}>N/A</p>
                  </div>
                  {listing.vin && (
                    <div className="col-span-2">
                      <p className="mb-1" style={{ color: activeTheme.text.secondary }}>VIN</p>
                      <p className="font-mono text-xs" style={{ color: activeTheme.text.primary }}>{listing.vin}</p>
                    </div>
                  )}
                </div>
              </div>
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
                      className="w-full rounded-xl h-12"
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
                <div className="text-sm text-center space-y-1 p-4 rounded-xl" style={{ backgroundColor: activeTheme.bg.secondary, color: activeTheme.text.secondary }}>
                  <p>1 views · 0 saves</p>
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

'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, Calendar, MapPin, Gauge, Fuel, Settings, ArrowLeft, Heart, Share2, CheckCircle2, Car, Shield, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { Navigation } from '@/components/navigation';
import { Footer } from '@/components/footer';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Database } from '@/types/database.types';
import { getVehicleTags } from '@/lib/vehicle-tags';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import ImageGalleryModal from '@/components/image-gallery-modal';

type Listing = Database['public']['Tables']['listings']['Row'];
type Dealer = Database['public']['Tables']['dealers']['Row'];

interface VehicleDetailsPageProps {
  params: {
    listingId: string;
  };
}

export default function VehicleDetailsPage({ params }: VehicleDetailsPageProps) {
  const router = useRouter();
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

        // Fetch images
        const { data: imageFiles } = await supabase.storage
          .from('vehicle-images')
          .list(`listings/${params.listingId}/`, {
            limit: 100,
            offset: 0,
          });

        if (imageFiles) {
          const imageUrls = imageFiles.map((file) => {
            const { data: urlData } = supabase.storage
              .from('vehicle-images')
              .getPublicUrl(`listings/${params.listingId}/${file.name}`);
            return urlData.publicUrl;
          });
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

    // Check if user is logged in
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      // Could show a login modal here
      alert("Please sign in to save vehicles");
      return;
    }

    setSavingState(true);

    try {
      if (saved) {
        // Remove from saved vehicles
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

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1 relative">
          {/* Hero Image */}
          <div 
            className="relative w-full aspect-[21/9] overflow-hidden cursor-pointer premium-image-frame"
            onClick={() => setGalleryOpen(true)}
          >
            {/* Blurred background layer */}
            <img 
              src={images[currentImageIndex]} 
              className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-40"
              aria-hidden="true"
            />
            
            {/* Foreground image - full fidelity */}
            <img 
              src={images[currentImageIndex]} 
              alt={vehicleTitle}
              className="relative z-10 w-full h-full object-contain"
            />
            
            {/* Navigation Buttons */}
            {images.length > 1 && (
              <>
                <Button
                  variant="outline"
                  size="icon"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm border-white/60 dark:border-zinc-700/60 hover:bg-white dark:hover:bg-zinc-800"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevImage();
                  }}
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm border-white/60 dark:border-zinc-700/60 hover:bg-white dark:hover:bg-zinc-800"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextImage();
                  }}
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </>
            )}
            
            {/* Border Overlay - Only on Image */}
            <div className="absolute inset-0 pointer-events-none z-10">
              {/* Top Border - Thick */}
              <div className="absolute top-0 left-0 right-0 h-20 bg-white/75 dark:bg-zinc-900/75" />
              
              {/* Left Border - Medium thickness */}
              <div className="absolute top-20 left-0 bottom-0 w-2 bg-gradient-to-b from-white/75 to-white dark:from-zinc-900/75 dark:to-zinc-900" />
              
              {/* Right Border - Medium thickness */}
              <div className="absolute top-20 right-0 bottom-0 w-2 bg-gradient-to-b from-white/75 to-white dark:from-zinc-900/75 dark:to-zinc-900" />
            </div>
            
            {/* Image Indicators */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-20">
              {images.map((_, idx) => (
                <div 
                  key={idx}
                  className={cn(
                    "w-8 h-1 rounded-full transition-all",
                    idx === currentImageIndex ? "bg-white" : "bg-white/30"
                  )}
                />
              ))}
            </div>
          </div>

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

            {/* Main Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column - Main Content (2/3 width) */}
              <div className="lg:col-span-2 space-y-8">
                {/* Header Section */}
                <div className="space-y-4">
                  {/* Smart Tags */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {getVehicleTags(listing).map((tag) => (
                      <span
                        key={tag.id}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-help",
                          tag.category === 'price' && tag.id === 'great-price' && "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400",
                          tag.category === 'price' && tag.id === 'fair-price' && "bg-blue-500/20 text-blue-600 dark:text-blue-400",
                          tag.category === 'price' && tag.id === 'above-market' && "bg-orange-500/20 text-orange-600 dark:text-orange-400",
                          tag.category === 'mileage' && tag.id === 'low-km' && "bg-green-500/20 text-green-600 dark:text-green-400",
                          tag.category === 'mileage' && tag.id === 'high-km' && "bg-amber-500/20 text-amber-600 dark:text-amber-400",
                          tag.category === 'freshness' && tag.id === 'new-arrival' && "bg-violet-500/20 text-violet-600 dark:text-violet-400",
                          tag.category === 'freshness' && tag.id === 'long-listed' && "bg-slate-500/20 text-slate-600 dark:text-slate-400",
                          tag.category === 'powertrain' && "bg-indigo-500/20 text-indigo-600 dark:text-indigo-400",
                          tag.category === 'ownership' && "bg-cyan-500/20 text-cyan-600 dark:text-cyan-400"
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
                      <h1 className="text-3xl md:text-4xl lg:text-5xl font-light tracking-tight bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent mb-4">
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
                  <p className="text-4xl md:text-5xl font-light text-foreground">
                    ${listing.price?.toLocaleString() || 'N/A'}
                  </p>
                </div>

                <Separator />

              {/* Overview Section */}
              <div>
                <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
                  Overview
                </h2>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {/* Mileage */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                    <Gauge className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Kilometers</p>
                      <p className="text-sm font-medium">
                        {listing.mileage?.toLocaleString() || 'N/A'} km
                      </p>
                    </div>
                  </div>

                  {/* Year */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                    <Calendar className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Year</p>
                      <p className="text-sm font-medium">{listing.year || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Transmission */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                    <Settings className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Transmission</p>
                      <p className="text-sm font-medium">
                        {listing.transmission_description || listing.transmission || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Fuel Type */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                    <Fuel className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Fuel Type</p>
                      <p className="text-sm font-medium">{listing.fuel_type || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Body Type */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                    <Car className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Body Type</p>
                      <p className="text-sm font-medium capitalize">{listing.body_type || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border">
                    <MapPin className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Location</p>
                      <p className="text-sm font-medium">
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

              <Separator />

              {/* Description */}
              {listing.description && (
                <div>
                  <h2 className="text-2xl font-light mb-4 bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
                    Description
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {listing.description}
                  </p>
                </div>
              )}

              <Separator />

              {/* Features */}
              <div>
                <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
                  Features
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="text-sm">M xDrive</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="text-sm">Carbon Fiber Roof</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="text-sm">Harman Kardon</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="text-sm">Adaptive M Suspension</span>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Additional Details */}
              <div>
                <h2 className="text-2xl font-light mb-6 bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
                  Additional Details
                </h2>
                <div className="grid grid-cols-2 gap-6 text-sm">
                  <div>
                    <p className="text-muted-foreground mb-1">Exterior Color</p>
                    <p className="font-medium">{listing.color || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground mb-1">Interior Color</p>
                    <p className="font-medium">N/A</p>
                  </div>
                  {listing.vin && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground mb-1">VIN</p>
                      <p className="font-mono text-xs">{listing.vin}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Sidebar (1/3 width) */}
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-32 space-y-6">
                {/* Seller Card */}
                <div className="rounded-xl border border-border p-6 space-y-4 bg-card/50 backdrop-blur-sm">
                  {listing.seller_type === 'dealer' && dealer ? (
                    // Dealer Seller Card
                    <>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                          <span className="text-lg font-semibold text-white">
                            {dealer.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{dealer.name}</p>
                            {dealer.verified && <Shield className="w-4 h-4 text-accent" />}
                          </div>
                          {dealer.rating && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <span className="text-yellow-400">
                                {'★'.repeat(Math.round(dealer.rating))}
                              </span>
                              <span>(Reviews)</span>
                            </div>
                          )}
                          {dealer.rating && (
                            <div className="text-xs text-accent mt-1">Carly {dealer.rating}</div>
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
                          <p className="font-semibold">Private Seller</p>
                          <p className="text-sm text-muted-foreground">Individual Seller</p>
                        </div>
                      </div>
                    </>
                  )}

                  <Separator />
                  
                  <div className="space-y-3">
                    <Button
                      className="w-full rounded-xl h-12"
                      style={{ 
                        background: 'linear-gradient(135deg, hsl(var(--accent-primary)), hsl(var(--accent-secondary)))',
                        color: 'hsl(var(--foreground))'
                      }}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Message Seller
                    </Button>
                    
                    <Button variant="outline" className="w-full rounded-xl h-12">
                      <Calendar className="w-4 h-4 mr-2" />
                      Request Appointment
                    </Button>
                  </div>

                  <Separator />
                  
                  {listing.seller_type === 'consumer' && (
                    <p className="text-xs text-muted-foreground text-center">
                      Private sellers are verified through identity checks
                    </p>
                  )}
                  
                  {listing.seller_type === 'dealer' && (
                    <p className="text-xs text-muted-foreground text-center">
                      <span className="text-accent hover:underline cursor-pointer">Sign in</span> to save and message sellers
                    </p>
                  )}
                </div>

                {/* Stats */}
                <div className="text-sm text-muted-foreground text-center space-y-1 p-4 rounded-xl bg-muted/30">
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

import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, Calendar, MapPin, Gauge, Fuel, Settings, Palette } from 'lucide-react';
import { VehicleImageGallery } from '@/components/vehicle-image-gallery';

const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface VehiclePageProps {
  params: {
    listingId: string;
  };
}

async function getVehicleListing(listingId: string) {
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .eq('id', listingId)
    .eq('status', 'published')
    .single();

  if (error || !data) {
    return null;
  }

  const { data: images } = await supabase.storage
    .from('vehicle-images')
    .list(`listings/${listingId}/`, {
      limit: 100,
      offset: 0,
    });

  const imageUrls = (images || []).map((file) => {
    const { data: urlData } = supabase.storage
      .from('vehicle-images')
      .getPublicUrl(`listings/${listingId}/${file.name}`);
    return urlData.publicUrl;
  });

  return { 
    listing: data, 
    images: imageUrls,
    // Don't block page render on image load
    revalidate: 300 // 5 minutes
  };
}

export async function generateMetadata({ params }: VehiclePageProps): Promise<Metadata> {
  const result = await getVehicleListing(params.listingId);

  if (!result) {
    return {
      title: 'Vehicle Not Found',
    };
  }

  const { listing, images } = result;
  
  // Construct SEO-optimized title: {year} {make} {model} {trim} for Sale | Carly
  const vehicleName = [listing.year, listing.make, listing.model, listing.trim]
    .filter(Boolean)
    .join(' ');
  const title = `${vehicleName} for Sale | Carly`;
  
  // Construct natural, keyword-rich description (140-160 chars)
  const fuelTypeFormatted = listing.fuel_type 
    ? listing.fuel_type.charAt(0).toUpperCase() + listing.fuel_type.slice(1) 
    : 'gas';
  const transmissionFormatted = listing.transmission_description || 
    (listing.transmission 
      ? listing.transmission.charAt(0).toUpperCase() + listing.transmission.slice(1) 
      : 'Automatic');
  const drivetrainFormatted = listing.drivetrain_description || 
    (listing.drivetrain ? listing.drivetrain.toUpperCase() : '');
  
  const description = `Explore this ${listing.year} ${listing.make} ${listing.model}${listing.trim ? ' ' + listing.trim : ''} with ${listing.mileage?.toLocaleString() || '0'} km, ${transmissionFormatted}, ${fuelTypeFormatted} engine, and ${drivetrainFormatted}. View photos, specs, and contact seller on Carly.`;
  
  const ogImage = images[0] || '/placeholder-vehicle.jpg';
  const canonicalUrl = `https://carly.ca/vehicles/${params.listingId}`;

  return {
    title,
    description: description.substring(0, 160),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description: description.substring(0, 160),
      images: [ogImage],
      type: 'website',
      url: canonicalUrl,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: description.substring(0, 160),
      images: [ogImage],
    },
  };
}

export default async function VehicleDetailsPage({ params }: VehiclePageProps) {
  const result = await getVehicleListing(params.listingId);

  if (!result) {
    notFound();
  }

  const { listing, images } = result;
  const vehicleTitle = `${listing.year || ''} ${listing.make || ''} ${listing.model || ''}${listing.trim ? ` ${listing.trim}` : ''}`.trim();

  // Map fuel_type to Schema.org format
  const schemaFuelType = listing.fuel_type === 'electric' ? 'Electric' : 
                        listing.fuel_type === 'hybrid' ? 'Hybrid' : 
                        'Gasoline';
  
  // Map drivetrain to Schema.org driveWheelConfiguration
  const schemaDriveConfig = listing.drivetrain === '4wd' ? 'FourWheelDrive' :
                           listing.drivetrain === 'awd' ? 'AllWheelDrive' :
                           listing.drivetrain === 'fwd' ? 'FrontWheelDrive' :
                           listing.drivetrain === 'rwd' ? 'RearWheelDrive' : 
                           'FrontWheelDrive';
  
  // Generate JSON-LD structured data
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    "name": vehicleTitle,
    "brand": {
      "@type": "Brand",
      "name": listing.make
    },
    "model": listing.model,
    "vehicleModelDate": listing.year,
    "vehicleTransmission": listing.transmission_description || listing.transmission,
    "fuelType": schemaFuelType,
    "driveWheelConfiguration": schemaDriveConfig,
    "mileageFromOdometer": {
      "@type": "QuantitativeValue",
      "value": listing.mileage,
      "unitCode": "KMT"
    },
    "offers": {
      "@type": "Offer",
      "price": listing.price,
      "priceCurrency": "CAD",
      "availability": "https://schema.org/InStock"
    },
    "image": images
  };

  return (
    <>
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      
      <main className="min-h-screen bg-stone-50 dark:bg-[#0A0A0F]">
        {/* Hero Image Gallery - Full Visual Focus */}
        <div className="w-full">
          <VehicleImageGallery images={images} vehicleTitle={vehicleTitle} />
        </div>

        {/* Content Container */}
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          {/* Title & Price Section */}
          <div className="py-16 lg:py-20 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
            <div className="flex-1">
              <h1 className="text-5xl lg:text-6xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 bg-clip-text text-transparent leading-tight">
                {vehicleTitle}
              </h1>
              {listing.verification_status && (
                <div className="mt-4">
                  <Badge variant="outline" className="text-xs uppercase tracking-wider">
                    {listing.verification_status}
                  </Badge>
                </div>
              )}
            </div>

            <div className="lg:text-right">
              <p className="text-sm text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-2">
                Price
              </p>
              <p className="text-5xl lg:text-6xl font-bold bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 bg-clip-text text-transparent">
                ${listing.price?.toLocaleString() || 'N/A'}
              </p>
            </div>
          </div>

          {/* Key Facts - Quick Overview */}
          <div className="pb-16 lg:pb-20 border-b border-zinc-200 dark:border-zinc-800/50">
            <div className="flex flex-wrap gap-8 lg:gap-12 text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center gap-3">
                <Gauge className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                <span className="text-lg">{listing.mileage?.toLocaleString() || 'N/A'} km</span>
              </div>
              {listing.transmission && (
                <div className="flex items-center gap-3">
                  <Settings className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                  <span className="text-lg">
                    {listing.transmission_description || 
                     (listing.transmission.charAt(0).toUpperCase() + listing.transmission.slice(1))}
                  </span>
                </div>
              )}
              {listing.fuel_type && (
                <div className="flex items-center gap-3">
                  <Fuel className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                  <span className="text-lg">{listing.fuel_type}</span>
                </div>
              )}
              {listing.drivetrain && (
                <div className="flex items-center gap-3">
                  <Palette className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                  <span className="text-lg">
                    {listing.drivetrain_description || listing.drivetrain.toUpperCase()}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {listing.description && (
            <div className="py-16 lg:py-20 border-b border-zinc-200 dark:border-zinc-800/50">
              <div className="max-w-3xl">
                <h2 className="text-2xl font-semibold mb-6 text-zinc-900 dark:text-zinc-100 tracking-tight">
                  About this vehicle
                </h2>
                <p className="text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed whitespace-pre-wrap">
                  {listing.description}
                </p>
              </div>
            </div>
          )}

          {/* Technical Specifications */}
          <div className="py-16 lg:py-20 border-b border-zinc-200 dark:border-zinc-800/50">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold mb-12 text-zinc-900 dark:text-zinc-100 tracking-tight">
                Technical Specifications
              </h2>
              <div className="space-y-6">
                <div className="flex items-baseline justify-between py-3">
                  <span className="text-sm text-zinc-500 dark:text-zinc-500 uppercase tracking-wider">Year</span>
                  <span className="text-lg text-zinc-900 dark:text-zinc-100 font-medium">{listing.year || 'N/A'}</span>
                </div>
                <div className="flex items-baseline justify-between py-3">
                  <span className="text-sm text-zinc-500 dark:text-zinc-500 uppercase tracking-wider">Make</span>
                  <span className="text-lg text-zinc-900 dark:text-zinc-100 font-medium">{listing.make || 'N/A'}</span>
                </div>
                <div className="flex items-baseline justify-between py-3">
                  <span className="text-sm text-zinc-500 dark:text-zinc-500 uppercase tracking-wider">Model</span>
                  <span className="text-lg text-zinc-900 dark:text-zinc-100 font-medium">{listing.model || 'N/A'}</span>
                </div>
                <div className="flex items-baseline justify-between py-3">
                  <span className="text-sm text-zinc-500 dark:text-zinc-500 uppercase tracking-wider">Trim</span>
                  <span className="text-lg text-zinc-900 dark:text-zinc-100 font-medium">{listing.trim || 'N/A'}</span>
                </div>
                <div className="flex items-baseline justify-between py-3">
                  <span className="text-sm text-zinc-500 dark:text-zinc-500 uppercase tracking-wider">VIN</span>
                  <span className="text-base text-zinc-900 dark:text-zinc-100 font-mono">{listing.vin}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Action Section */}
          <div className="py-16 lg:py-20">
            <div className="max-w-2xl mx-auto">
              <div className="flex flex-col items-center text-center space-y-8">
                <div>
                  <h2 className="text-2xl font-semibold mb-3 text-zinc-900 dark:text-zinc-100 tracking-tight">
                    Interested in this vehicle?
                  </h2>
                  <p className="text-zinc-600 dark:text-zinc-400">
                    Contact the seller to schedule a test drive or ask questions
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                  <Button className="flex-1" size="lg">
                    <MessageSquare className="mr-2 h-5 w-5" />
                    Contact Seller
                  </Button>
                  <Button variant="outline" className="flex-1" size="lg">
                    <Calendar className="mr-2 h-5 w-5" />
                    Schedule Test Drive
                  </Button>
                </div>

                <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-500 pt-4">
                  <MapPin className="h-4 w-4" />
                  <span>Contact seller for location details</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MessageSquare, Calendar, MapPin, Gauge, Fuel, Settings, Palette } from 'lucide-react';
import Image from 'next/image';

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

  return { listing: data, images: imageUrls };
}

export async function generateMetadata({ params }: VehiclePageProps): Promise<Metadata> {
  const result = await getVehicleListing(params.listingId);

  if (!result) {
    return {
      title: 'Vehicle Not Found',
    };
  }

  const { listing, images } = result;
  const title = `${listing.year || ''} ${listing.make || ''} ${listing.model || ''}${listing.trim ? ` ${listing.trim}` : ''}`.trim();
  const description = listing.description || `${title} - ${listing.mileage?.toLocaleString() || 'N/A'} km - $${listing.price?.toLocaleString() || 'N/A'}`;
  const ogImage = images[0] || '/placeholder-vehicle.jpg';

  return {
    title: `${title} | Premium Vehicle Marketplace`,
    description,
    openGraph: {
      title,
      description,
      images: [ogImage],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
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

  return (
    <main className="min-h-screen bg-stone-50 dark:bg-[#0A0A0F]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="aspect-[21/9] overflow-hidden rounded-2xl bg-zinc-900">
              {images.length > 0 ? (
                <Image
                  src={images[0]}
                  alt={`${vehicleTitle} - Main Image`}
                  width={1400}
                  height={600}
                  className="h-full w-full object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full items-center justify-center text-zinc-500">
                  No image available
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {images.slice(1, 9).map((url, idx) => (
                  <div key={idx} className="aspect-video overflow-hidden rounded-lg">
                    <Image
                      src={url}
                      alt={`${vehicleTitle} - Image ${idx + 2}`}
                      width={300}
                      height={200}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <Card className="p-6 space-y-6">
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 bg-clip-text text-transparent mb-2">
                  {vehicleTitle}
                </h1>
                {listing.verification_status && (
                  <Badge variant="outline" className="text-sm">
                    {listing.verification_status}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-zinc-700 dark:text-zinc-300">
                <div className="flex items-center gap-2">
                  <Gauge className="h-5 w-5" />
                  <span>{listing.mileage?.toLocaleString() || 'N/A'} km</span>
                </div>
                {listing.transmission && (
                  <div className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    <span>{listing.transmission}</span>
                  </div>
                )}
                {listing.fuel_type && (
                  <div className="flex items-center gap-2">
                    <Fuel className="h-5 w-5" />
                    <span>{listing.fuel_type}</span>
                  </div>
                )}
                {listing.drivetrain && (
                  <div className="flex items-center gap-2">
                    <Palette className="h-5 w-5" />
                    <span>{listing.drivetrain}</span>
                  </div>
                )}
              </div>

              {listing.description && (
                <div>
                  <h2 className="text-2xl font-semibold mb-3 text-zinc-900 dark:text-zinc-100">
                    Description
                  </h2>
                  <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                    {listing.description}
                  </p>
                </div>
              )}

              <div>
                <h2 className="text-2xl font-semibold mb-4 text-zinc-900 dark:text-zinc-100">
                  Specifications
                </h2>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium text-zinc-500 dark:text-zinc-400">Year:</span>
                      <span className="ml-2 text-zinc-900 dark:text-zinc-100">{listing.year || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="font-medium text-zinc-500 dark:text-zinc-400">Make:</span>
                      <span className="ml-2 text-zinc-900 dark:text-zinc-100">{listing.make || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="font-medium text-zinc-500 dark:text-zinc-400">Model:</span>
                      <span className="ml-2 text-zinc-900 dark:text-zinc-100">{listing.model || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium text-zinc-500 dark:text-zinc-400">Trim:</span>
                      <span className="ml-2 text-zinc-900 dark:text-zinc-100">{listing.trim || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="font-medium text-zinc-500 dark:text-zinc-400">VIN:</span>
                      <span className="ml-2 text-zinc-900 dark:text-zinc-100 font-mono text-xs">{listing.vin}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="p-6 space-y-6 sticky top-8">
              <div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-2">
                  Price
                </p>
                <p className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 bg-clip-text text-transparent">
                  ${listing.price?.toLocaleString() || 'N/A'}
                </p>
              </div>

              <div className="space-y-3">
                <Button className="w-full" size="lg">
                  <MessageSquare className="mr-2 h-5 w-5" />
                  Contact Seller
                </Button>
                <Button variant="outline" className="w-full" size="lg">
                  <Calendar className="mr-2 h-5 w-5" />
                  Schedule Test Drive
                </Button>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <MapPin className="h-5 w-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Location</p>
                    <p>Contact seller for details</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}

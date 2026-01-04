"use client";

import { useState, useEffect, useCallback, memo } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface VehicleImageGalleryProps {
  images: string[];
  vehicleTitle: string;
}

// Generate descriptive alt text for each image based on position
function getImageAltText(vehicleTitle: string, index: number, total: number): string {
  const contexts = [
    'front view',
    'side view',
    'rear view',
    'interior view',
    'dashboard view',
    'engine view',
    'wheel detail',
    'additional view'
  ];
  
  const context = contexts[index] || contexts[contexts.length - 1];
  return `${vehicleTitle} ${context}`;
}

// Memoized thumbnail to prevent re-renders
const GalleryThumbnail = memo(({ 
  url, 
  idx, 
  isSelected, 
  onClick, 
  vehicleTitle,
  totalImages
}: { 
  url: string; 
  idx: number; 
  isSelected: boolean; 
  onClick: () => void;
  vehicleTitle: string;
  totalImages: number;
}) => (
  <button
    onClick={onClick}
    className={cn(
      "relative aspect-video overflow-hidden rounded",
      "transition-all duration-200",
      "focus:outline-none focus:ring-1 focus:ring-indigo-400",
      isSelected
        ? "ring-1 ring-indigo-500 opacity-100 scale-105"
        : "opacity-40 hover:opacity-80"
    )}
    aria-label={`View image ${idx + 1}`}
  >
    <Image
      src={url}
      alt={getImageAltText(vehicleTitle, idx, totalImages)}
      fill
      className="object-cover"
      sizes="120px"
      loading="eager"
    />
  </button>
));

GalleryThumbnail.displayName = "GalleryThumbnail";

export function VehicleImageGallery({ images, vehicleTitle }: VehicleImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Aggressively preload adjacent images + thumbnails
  useEffect(() => {
    if (typeof window === 'undefined' || images.length === 0) return;

    const preloadImage = (url: string) => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'image';
      link.href = url;
      document.head.appendChild(link);
    };

    // Preload next and previous images
    const nextIndex = (selectedIndex + 1) % images.length;
    const prevIndex = selectedIndex === 0 ? images.length - 1 : selectedIndex - 1;
    
    if (images[nextIndex]) preloadImage(images[nextIndex]);
    if (images[prevIndex] && prevIndex !== nextIndex) preloadImage(images[prevIndex]);

    // Preload next 2 images for smooth scrubbing
    const nextNext = (selectedIndex + 2) % images.length;
    if (images[nextNext] && nextNext !== nextIndex) preloadImage(images[nextNext]);
  }, [selectedIndex, images]);

  // Keyboard navigation with useCallback to prevent re-renders
  const navigatePrevious = useCallback(() => {
    setSelectedIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  const navigateNext = useCallback(() => {
    setSelectedIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        navigatePrevious();
      } else if (e.key === "ArrowRight") {
        navigateNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigatePrevious, navigateNext]);

  if (images.length === 0) {
    return (
      <div className="aspect-[21/9] overflow-hidden bg-zinc-900 flex items-center justify-center text-zinc-500">
        No images available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main preview with navigation */}
      <div className="relative aspect-[21/9] overflow-hidden bg-zinc-900 group">
        <Image
          src={images[selectedIndex]}
          alt={getImageAltText(vehicleTitle, selectedIndex, images.length)}
          fill
          className="object-contain"
          priority={selectedIndex === 0}
          sizes="(max-width: 1536px) 100vw, 1536px"
          quality={90}
          loading={selectedIndex === 0 ? "eager" : "lazy"}
        />

        {/* Navigation arrows - only show on hover if multiple images */}
        {images.length > 1 && (
          <>
            <button
              onClick={navigatePrevious}
              className={cn(
                "absolute left-6 top-1/2 -translate-y-1/2 z-10",
                "p-2.5 rounded-full bg-black/30 text-white/90",
                "transition-all duration-200",
                "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
                "hover:bg-black/50 active:scale-95",
                "focus:outline-none focus:ring-2 focus:ring-white/30"
              )}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={navigateNext}
              className={cn(
                "absolute right-6 top-1/2 -translate-y-1/2 z-10",
                "p-2.5 rounded-full bg-black/30 text-white/90",
                "transition-all duration-200",
                "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
                "hover:bg-black/50 active:scale-95",
                "focus:outline-none focus:ring-2 focus:ring-white/30"
              )}
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Image counter - show on hover */}
            <div className="absolute bottom-6 right-6 px-3 py-1.5 rounded-full bg-black/30 text-white/90 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              {selectedIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail gallery - subtle and secondary */}
      {images.length > 1 && (
        <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-10 gap-2 px-6 lg:px-12 pb-8">
          {images.map((url, idx) => (
            <GalleryThumbnail
              key={url}
              url={url}
              idx={idx}
              isSelected={selectedIndex === idx}
              onClick={() => setSelectedIndex(idx)}
              vehicleTitle={vehicleTitle}
              totalImages={images.length}
            />
          ))}
        </div>
      )}
    </div>
  );
}

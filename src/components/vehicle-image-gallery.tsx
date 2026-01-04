"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface VehicleImageGalleryProps {
  images: string[];
  vehicleTitle: string;
}

export function VehicleImageGallery({ images, vehicleTitle }: VehicleImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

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
  }, [selectedIndex, images.length]);

  const navigatePrevious = () => {
    setSelectedIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const navigateNext = () => {
    setSelectedIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  if (images.length === 0) {
    return (
      <div className="aspect-[21/9] overflow-hidden rounded-2xl bg-zinc-900 flex items-center justify-center text-zinc-500">
        No images available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main preview with navigation */}
      <div className="relative aspect-[21/9] overflow-hidden rounded-2xl bg-zinc-900 group">
        <Image
          src={images[selectedIndex]}
          alt={`${vehicleTitle} - Image ${selectedIndex + 1}`}
          fill
          className="object-contain transition-opacity duration-300"
          style={{ filter: 'drop-shadow(0 0 24px rgba(140, 90, 255, 0.3))' }}
          priority={selectedIndex === 0}
          sizes="(max-width: 1536px) 90vw, 1536px"
        />

        {/* Navigation arrows - only show if multiple images */}
        {images.length > 1 && (
          <>
            <button
              onClick={navigatePrevious}
              className={cn(
                "absolute left-4 top-1/2 -translate-y-1/2 z-10",
                "p-3 rounded-full bg-black/50 text-white",
                "transition-all duration-200",
                "hover:bg-black/70 active:scale-95",
                "focus:outline-none focus:ring-2 focus:ring-white/50"
              )}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              onClick={navigateNext}
              className={cn(
                "absolute right-4 top-1/2 -translate-y-1/2 z-10",
                "p-3 rounded-full bg-black/50 text-white",
                "transition-all duration-200",
                "hover:bg-black/70 active:scale-95",
                "focus:outline-none focus:ring-2 focus:ring-white/50"
              )}
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            {/* Image counter */}
            <div className="absolute bottom-4 right-4 px-3 py-1 rounded-full bg-black/50 text-white text-sm">
              {selectedIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail gallery */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
          {images.map((url, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedIndex(idx)}
              className={cn(
                "relative aspect-video overflow-hidden rounded-lg",
                "transition-all duration-200",
                "focus:outline-none focus:ring-2 focus:ring-indigo-500",
                selectedIndex === idx
                  ? "ring-2 ring-indigo-600 opacity-100"
                  : "opacity-60 hover:opacity-100"
              )}
              aria-label={`View image ${idx + 1}`}
            >
              <Image
                src={url}
                alt={`${vehicleTitle} - Thumbnail ${idx + 1}`}
                fill
                className="object-cover"
                sizes="150px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

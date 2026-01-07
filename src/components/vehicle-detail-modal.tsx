"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Vehicle } from "@/components/vehicle-card";
import { X, Calendar, MessageSquare, Heart, Share2, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface VehicleDetailModalProps {
  vehicle: Vehicle;
  isOpen: boolean;
  onClose: () => void;
}

export function VehicleDetailModal({ vehicle, isOpen, onClose }: VehicleDetailModalProps) {
  const { theme } = useTheme();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [saved, setSaved] = useState(vehicle.saved || false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  // Mock multiple images
  const images = [
    vehicle.image,
    vehicle.image,
    vehicle.image,
  ];

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const specs = [
    { label: "Make", value: vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase() },
    { label: "Model", value: vehicle.model },
    { label: "Year", value: vehicle.year.toString() },
    { label: "Price", value: `$${vehicle.price.toLocaleString()}` },
    { label: "Kilometers", value: `${vehicle.mileage.toLocaleString()} km` },
    { label: "Transmission", value: vehicle.transmission.charAt(0).toUpperCase() + vehicle.transmission.slice(1) },
    { label: "Drivetrain", value: vehicle.drivetrain.toUpperCase() },
    { label: "Fuel Type", value: vehicle.fuelType },
    { label: "Condition", value: "Excellent" },
    { label: "Exterior Color", value: "Midnight Blue" },
    { label: "Interior Color", value: "Black Leather" },
    { label: "VIN", value: "1HGBH41JXMN109186" },
    { label: "Stock Number", value: "VH2024-001" },
  ];

  const features = [
    "Premium Sound System",
    "Navigation System",
    "Backup Camera",
    "Blind Spot Monitoring",
    "Adaptive Cruise Control",
    "Heated Seats",
    "Sunroof/Moonroof",
    "Keyless Entry",
    "Remote Start",
    "Parking Sensors",
    "Lane Departure Warning",
    "Apple CarPlay/Android Auto",
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto p-0 border-0">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors backdrop-blur-sm"
          aria-label="Close"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Image Carousel */}
        <div className="relative aspect-[21/9] bg-black">
          <img
            src={images[currentImageIndex]}
            alt={`${vehicle.year} ${vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} ${vehicle.model}`}
            className="w-full h-full object-cover"
          />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

          {/* Navigation Arrows */}
          <button
            onClick={prevImage}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={nextImage}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
            aria-label="Next image"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Image Counter */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/50 text-white text-sm">
            {currentImageIndex + 1} / {images.length}
          </div>

          {/* Price Tag */}
          <div className="absolute bottom-4 right-4 px-6 py-3 rounded-full bg-black/50 backdrop-blur-xl">
            <span className="text-2xl font-bold gradient-text">
              ${vehicle.price.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h2 className="text-4xl font-bold mb-2">
                {vehicle.year} {vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} {vehicle.model}
              </h2>
              <p className="text-muted-foreground">
                {vehicle.mileage.toLocaleString()} km • {vehicle.transmission.charAt(0).toUpperCase() + vehicle.transmission.slice(1)} • {vehicle.fuelType}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setSaved(!saved)}
                className={cn(
                  "p-3 rounded-full transition-all",
                  saved
                    ? "bg-red-500 text-white"
                    : "bg-secondary hover:bg-secondary/80"
                )}
                aria-label={saved ? "Unsave" : "Save"}
              >
                <Heart className={cn("w-5 h-5", saved && "fill-current")} />
              </button>
              <button
                className="p-3 rounded-full bg-secondary hover:bg-secondary/80 transition-colors"
                aria-label="Share"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex gap-4 mb-6">
            <button className="flex-1 py-4 rounded-xl bg-gradient-to-r from-red-600 via-yellow-600 to-yellow-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
              <Calendar className="w-5 h-5" />
              Schedule Test Drive
            </button>
            <button className="flex-1 py-4 rounded-xl border-2 border-border hover:bg-secondary/50 transition-colors font-medium flex items-center justify-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Contact Seller
            </button>
          </div>

          {/* View Full Details Link */}
          <a 
            href={`/vehicles/${vehicle.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block mb-12 py-3 px-6 rounded-xl border-2 border-red-600/30 hover:border-red-600 hover:bg-red-600/10 transition-all font-medium text-center bg-gradient-to-r from-red-600 via-yellow-600 to-yellow-500 bg-clip-text text-transparent"
          >
            View Full Details & SEO Page
          </a>

          {/* Specifications Grid */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6">Specifications</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {specs.map((spec) => (
                <div key={spec.label}>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                    {spec.label}
                  </p>
                  <p className="font-semibold">{spec.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Features */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6">Features & Options</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-2 text-sm"
                >
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-red-600 to-yellow-500" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-2xl font-bold mb-4">Description</h3>
            <p className="text-muted-foreground leading-relaxed">
              This stunning {vehicle.year} {vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} {vehicle.model} represents the pinnacle 
              of automotive excellence. Meticulously maintained and in exceptional condition, this 
              vehicle offers an unparalleled driving experience. With only {vehicle.mileage.toLocaleString()} 
              kilometers on the odometer, it has been garage-kept and serviced at authorized dealerships. 
              The vehicle comes with a comprehensive service history and is ready for its next discerning owner.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import JSZip from 'jszip';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X, Upload, GripVertical, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { trimWhiteBorders } from '@/lib/trim-white-borders';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface ImageFile {
  id: string;
  file?: File;
  preview: string;
  existingPath?: string;
  existingImageId?: string;
}

interface ImageUploadModalProps {
  open: boolean;
  onClose: () => void;
  listingId: string;
  onUploadComplete: () => void;
}

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function SortableImage({ image, onRemove }: { image: ImageFile; onRemove: (id: string) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative group aspect-square rounded-lg overflow-hidden border-2 border-zinc-800 dark:border-zinc-700 bg-zinc-900"
    >
      <img
        src={image.preview}
        alt="Preview"
        className="w-full h-full object-cover"
      />
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 left-2 p-1.5 bg-black/60 backdrop-blur-sm rounded cursor-grab active:cursor-grabbing hover:bg-black/80 transition-colors"
      >
        <GripVertical className="h-4 w-4 text-white" />
      </div>
      <button
        onClick={() => onRemove(image.id)}
        className="absolute top-2 right-2 p-1.5 bg-red-600/80 backdrop-blur-sm rounded hover:bg-red-600 transition-colors"
      >
        <X className="h-4 w-4 text-white" />
      </button>
    </div>
  );
}

export default function ImageUploadModal({ open, onClose, listingId, onUploadComplete }: ImageUploadModalProps) {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load existing images when modal opens
  useEffect(() => {
    if (open && listingId) {
      loadExistingImages();
    }
  }, [open, listingId]);

  const loadExistingImages = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('vehicle_images')
        .select('*')
        .eq('listing_id', listingId)
        .order('sort_order', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        const existingImages: ImageFile[] = data.map((img) => {
          const { data: { publicUrl } } = supabase.storage
            .from(img.bucket)
            .getPublicUrl(img.path);

          return {
            id: img.id,
            preview: publicUrl,
            existingPath: img.path,
            existingImageId: img.id,
          };
        });
        setImages(existingImages);
      }
    } catch (error: any) {
      console.error('Failed to load images:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateImage = (file: File): boolean => {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: `${file.name} is not a supported image format`,
        variant: "destructive",
      });
      return false;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "File too large",
        description: `${file.name} exceeds 10MB limit`,
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const processImageFiles = useCallback(async (files: File[]) => {
    const validFiles = files.filter(validateImage);
    
    // Trim white borders from all images
    const processedFiles = await Promise.all(
      validFiles.map(async (file) => {
        try {
          return await trimWhiteBorders(file);
        } catch (error) {
          console.warn('Failed to trim borders for', file.name, error);
          return file; // Return original if trimming fails
        }
      })
    );
    
    const newImages: ImageFile[] = processedFiles.map(file => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages(prev => [...prev, ...newImages]);
  }, []);

  const processZipFile = useCallback(async (zipFile: File) => {
    try {
      const zip = await JSZip.loadAsync(zipFile);
      const imageFiles: File[] = [];

      for (const [filename, file] of Object.entries(zip.files)) {
        if (!file.dir && /\.(jpg|jpeg|png|webp)$/i.test(filename)) {
          const blob = await file.async('blob');
          const mimeType = filename.toLowerCase().endsWith('.png') ? 'image/png' :
                          filename.toLowerCase().endsWith('.webp') ? 'image/webp' :
                          'image/jpeg';
          const imageFile = new File([blob], filename, { type: mimeType });
          imageFiles.push(imageFile);
        }
      }

      if (imageFiles.length === 0) {
        toast({
          title: "No images found",
          description: "The zip file doesn't contain any valid images",
          variant: "destructive",
        });
        return;
      }

      await processImageFiles(imageFiles);
      toast({
        title: "Zip extracted",
        description: `Found ${imageFiles.length} images`,
      });
    } catch (error) {
      toast({
        title: "Failed to extract zip",
        description: "Please ensure the file is a valid zip archive",
        variant: "destructive",
      });
    }
  }, [processImageFiles, toast]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const zipFiles = acceptedFiles.filter(f => f.type === 'application/zip' || f.name.endsWith('.zip'));
    const imageFiles = acceptedFiles.filter(f => !zipFiles.includes(f));

    if (imageFiles.length > 0) {
      await processImageFiles(imageFiles);
    }

    for (const zipFile of zipFiles) {
      await processZipFile(zipFile);
    }
  }, [processImageFiles, processZipFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.webp'],
      'application/zip': ['.zip'],
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setImages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const removeImage = async (id: string) => {
    const image = images.find(img => img.id === id);
    
    if (image?.existingImageId) {
      // Call backend endpoint for secure deletion
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          toast({
            title: "Authentication required",
            description: "Please sign in to delete photos",
            variant: "destructive",
          });
          return;
        }

        const response = await supabase.functions.invoke('supabase-functions-delete-car-photo', {
          body: { photo_id: image.existingImageId },
        });

        if (response.error) {
          throw new Error(response.error.message || 'Failed to delete photo');
        }

        toast({
          title: "Image deleted",
          description: "Image removed successfully",
        });
      } catch (error: any) {
        toast({
          title: "Delete failed",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
    }

    setImages(prev => {
      if (image?.preview && !image.existingImageId) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter(img => img.id !== id);
    });
  };

  const handleSave = async () => {
    if (images.length === 0) {
      toast({
        title: "No images",
        description: "Please add at least one image",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      // Upload new images
      for (let i = 0; i < images.length; i++) {
        const image = images[i];

        // Skip existing images that haven't been moved
        if (image.existingImageId) {
          // Update sort order for existing images
          const { error: updateError } = await supabase
            .from('vehicle_images')
            .update({
              sort_order: i,
              is_primary: i === 0,
            })
            .eq('id', image.existingImageId);

          if (updateError) throw updateError;
          continue;
        }

        // Upload new images
        if (image.file) {
          const fileExt = image.file.name.split('.').pop();
          const fileName = `${Date.now()}-${i}.${fileExt}`;
          const filePath = `listings/${listingId}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('vehicle-images')
            .upload(filePath, image.file);

          if (uploadError) {
            throw uploadError;
          }

          // Insert into vehicle_images table
          const { error: insertError } = await supabase
            .from('vehicle_images')
            .insert({
              listing_id: listingId,
              bucket: 'vehicle-images',
              path: filePath,
              is_primary: i === 0,
              sort_order: i,
            });

          if (insertError) {
            throw insertError;
          }
        }
      }

      toast({
        title: "Success",
        description: "Images saved successfully",
      });

      // Cleanup new image previews
      images.forEach(img => {
        if (img.file && !img.existingImageId) {
          URL.revokeObjectURL(img.preview);
        }
      });
      setImages([]);
      onUploadComplete();
      onClose();
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload images",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    images.forEach(img => URL.revokeObjectURL(img.preview));
    setImages([]);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 border-zinc-800">
        <DialogHeader>
          <DialogTitle className="text-2xl font-light bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
            Manage Vehicle Images
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          </div>
        ) : (
          <div className="space-y-6">
          {/* Drop Zone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all ${
              isDragActive
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-zinc-700 hover:border-zinc-600 bg-zinc-900/50'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-12 w-12 mx-auto mb-4 text-zinc-500" />
            <p className="text-lg font-medium text-zinc-300 mb-2">
              Drop images, folders, or zip files here
            </p>
            <p className="text-sm text-zinc-500">
              Supports JPG, PNG, WEBP (max 10MB per file)
            </p>
          </div>

          {/* Staging Area */}
          {images.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-zinc-300">
                  {images.length} {images.length === 1 ? 'Image' : 'Images'} Ready
                </h3>
                <p className="text-sm text-zinc-500">
                  First image will be the cover photo
                </p>
              </div>

              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={images.map(img => img.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    {images.map((image, index) => (
                      <div key={image.id} className="relative">
                        <SortableImage image={image} onRemove={removeImage} />
                        {index === 0 && (
                          <div className="absolute -top-2 -left-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold px-2 py-1 rounded">
                            COVER
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          )}
        </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={uploading}
            className="border-zinc-700 hover:bg-zinc-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={uploading || images.length === 0}
            className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500"
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              `Save ${images.length} ${images.length === 1 ? 'Image' : 'Images'}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

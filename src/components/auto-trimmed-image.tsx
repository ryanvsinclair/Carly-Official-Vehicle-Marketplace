"use client";

import { useState, useEffect, useRef } from 'react';

interface AutoTrimmedImageProps {
  src: string;
  alt: string;
  style?: React.CSSProperties;
  className?: string;
}

function isNearWhite(r: number, g: number, b: number): boolean {
  return r > 240 && g > 240 && b > 240;
}

function analyzeRow(pixels: Uint8ClampedArray, y: number, width: number): boolean {
  let whitePixels = 0;
  for (let x = 0; x < width; x++) {
    const idx = (y * width + x) * 4;
    if (isNearWhite(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
      whitePixels++;
    }
  }
  return whitePixels / width >= 0.98;
}

function analyzeColumn(pixels: Uint8ClampedArray, x: number, width: number, height: number): boolean {
  let whitePixels = 0;
  for (let y = 0; y < height; y++) {
    const idx = (y * width + x) * 4;
    if (isNearWhite(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
      whitePixels++;
    }
  }
  return whitePixels / height >= 0.98;
}

interface CropData {
  top: number;
  bottom: number;
  left: number;
  right: number;
  shouldCrop: boolean;
}

function detectWhiteBorders(imageData: ImageData): CropData {
  const { data: pixels, width, height } = imageData;

  let top = 0;
  for (let y = 0; y < height; y++) {
    if (!analyzeRow(pixels, y, width)) break;
    top = y + 1;
  }

  let bottom = 0;
  for (let y = height - 1; y >= 0; y--) {
    if (!analyzeRow(pixels, y, width)) break;
    bottom = height - y;
  }

  let left = 0;
  for (let x = 0; x < width; x++) {
    if (!analyzeColumn(pixels, x, width, height)) break;
    left = x + 1;
  }

  let right = 0;
  for (let x = width - 1; x >= 0; x--) {
    if (!analyzeColumn(pixels, x, width, height)) break;
    right = width - x;
  }

  const maxCropWidth = Math.floor(width * 0.15);
  const maxCropHeight = Math.floor(height * 0.15);

  if (top > maxCropHeight || bottom > maxCropHeight || left > maxCropWidth || right > maxCropWidth) {
    return { top: 0, bottom: 0, left: 0, right: 0, shouldCrop: false };
  }

  const totalCrop = top + bottom + left + right;
  if (totalCrop < 12) {
    return { top: 0, bottom: 0, left: 0, right: 0, shouldCrop: false };
  }

  return { top, bottom, left, right, shouldCrop: true };
}

export function AutoTrimmedImage({ src, alt, style, className }: AutoTrimmedImageProps) {
  const [trimmedSrc, setTrimmedSrc] = useState<string>(src);
  const [isProcessing, setIsProcessing] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const processImage = async () => {
      setIsProcessing(true);
      
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load image'));
          img.src = src;
        });

        if (!mounted) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        
        if (!ctx) {
          setTrimmedSrc(src);
          setIsProcessing(false);
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const analysis = detectWhiteBorders(imageData);

        if (!analysis.shouldCrop) {
          if (mounted) {
            setTrimmedSrc(src);
            setIsProcessing(false);
          }
          return;
        }

        const cropX = analysis.left;
        const cropY = analysis.top;
        const cropWidth = canvas.width - analysis.left - analysis.right;
        const cropHeight = canvas.height - analysis.top - analysis.bottom;

        const croppedCanvas = document.createElement('canvas');
        const croppedCtx = croppedCanvas.getContext('2d');
        
        if (!croppedCtx) {
          if (mounted) {
            setTrimmedSrc(src);
            setIsProcessing(false);
          }
          return;
        }

        croppedCanvas.width = cropWidth;
        croppedCanvas.height = cropHeight;

        croppedCtx.drawImage(
          canvas,
          cropX,
          cropY,
          cropWidth,
          cropHeight,
          0,
          0,
          cropWidth,
          cropHeight
        );

        const croppedDataUrl = croppedCanvas.toDataURL('image/jpeg', 0.95);
        
        if (mounted) {
          setTrimmedSrc(croppedDataUrl);
          setIsProcessing(false);
        }

      } catch (error) {
        console.warn('Failed to trim white borders:', error);
        if (mounted) {
          setTrimmedSrc(src);
          setIsProcessing(false);
        }
      }
    };

    processImage();

    return () => {
      mounted = false;
    };
  }, [src]);

  return (
    <>
      <img
        src={trimmedSrc}
        alt={alt}
        style={{
          ...style,
          opacity: isProcessing ? 0.7 : 1,
          transition: 'opacity 0.2s',
        }}
        className={className}
      />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </>
  );
}

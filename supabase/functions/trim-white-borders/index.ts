import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ImageAnalysis {
  top: number;
  bottom: number;
  left: number;
  right: number;
  shouldCrop: boolean;
}

function isNearWhite(r: number, g: number, b: number): boolean {
  return r > 240 && g > 240 && b > 240;
}

function analyzeRow(pixels: Uint8Array, y: number, width: number): boolean {
  let whitePixels = 0;
  for (let x = 0; x < width; x++) {
    const idx = (y * width + x) * 4;
    if (isNearWhite(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
      whitePixels++;
    }
  }
  return whitePixels / width >= 0.98;
}

function analyzeColumn(pixels: Uint8Array, x: number, width: number, height: number): boolean {
  let whitePixels = 0;
  for (let y = 0; y < height; y++) {
    const idx = (y * width + x) * 4;
    if (isNearWhite(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
      whitePixels++;
    }
  }
  return whitePixels / height >= 0.98;
}

async function detectWhiteBorders(imageData: Uint8Array, width: number, height: number): Promise<ImageAnalysis> {
  // Scan from top
  let top = 0;
  for (let y = 0; y < height; y++) {
    if (!analyzeRow(imageData, y, width)) break;
    top = y + 1;
  }

  // Scan from bottom
  let bottom = 0;
  for (let y = height - 1; y >= 0; y--) {
    if (!analyzeRow(imageData, y, width)) break;
    bottom = height - y;
  }

  // Scan from left
  let left = 0;
  for (let x = 0; x < width; x++) {
    if (!analyzeColumn(imageData, x, width, height)) break;
    left = x + 1;
  }

  // Scan from right
  let right = 0;
  for (let x = width - 1; x >= 0; x--) {
    if (!analyzeColumn(imageData, x, width, height)) break;
    right = width - x;
  }

  // Safety constraints: never crop more than 15% per side
  const maxCropWidth = Math.floor(width * 0.15);
  const maxCropHeight = Math.floor(height * 0.15);

  if (top > maxCropHeight || bottom > maxCropHeight || left > maxCropWidth || right > maxCropWidth) {
    return { top: 0, bottom: 0, left: 0, right: 0, shouldCrop: false };
  }

  // Don't crop if borders are too small (< 3px noise)
  const totalCrop = top + bottom + left + right;
  if (totalCrop < 12) {
    return { top: 0, bottom: 0, left: 0, right: 0, shouldCrop: false };
  }

  return {
    top,
    bottom,
    left,
    right,
    shouldCrop: true,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const imageFile = formData.get('image') as File;
    const listingId = formData.get('listingId') as string;

    if (!imageFile || !listingId) {
      throw new Error('Missing image or listingId');
    }

    // Read image data
    const arrayBuffer = await imageFile.arrayBuffer();
    const imageBytes = new Uint8Array(arrayBuffer);

    // Decode image to get pixel data
    // Note: In a real implementation, you'd use an image processing library
    // For now, this is a simplified version that would need sharp or similar
    const img = await decodeImage(imageBytes);
    
    const analysis = await detectWhiteBorders(img.data, img.width, img.height);

    if (!analysis.shouldCrop) {
      // No cropping needed, return original
      return new Response(
        JSON.stringify({ 
          cropped: false, 
          message: 'No significant white borders detected' 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    // Crop the image
    const croppedImage = cropImage(
      img,
      analysis.left,
      analysis.top,
      img.width - analysis.left - analysis.right,
      img.height - analysis.top - analysis.bottom
    );

    // Encode back to JPEG/PNG
    const encodedImage = await encodeImage(croppedImage);

    return new Response(
      JSON.stringify({
        cropped: true,
        originalDimensions: { width: img.width, height: img.height },
        croppedDimensions: { width: croppedImage.width, height: croppedImage.height },
        trimmed: analysis,
        imageData: Array.from(encodedImage),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error processing image:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});

// Placeholder functions - would use actual image library in production
async function decodeImage(bytes: Uint8Array): Promise<{ data: Uint8Array; width: number; height: number }> {
  // This would use an actual image decoding library
  throw new Error("Image decoding not implemented - requires image processing library");
}

function cropImage(img: any, x: number, y: number, width: number, height: number): any {
  // This would use an actual image cropping library
  throw new Error("Image cropping not implemented - requires image processing library");
}

async function encodeImage(img: any): Promise<Uint8Array> {
  // This would encode to JPEG/PNG
  throw new Error("Image encoding not implemented - requires image processing library");
}

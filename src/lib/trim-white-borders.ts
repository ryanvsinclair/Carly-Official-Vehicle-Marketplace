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

function detectWhiteBorders(imageData: ImageData): ImageAnalysis {
  const { data: pixels, width, height } = imageData;

  // Scan from top
  let top = 0;
  for (let y = 0; y < height; y++) {
    if (!analyzeRow(pixels, y, width)) break;
    top = y + 1;
  }

  // Scan from bottom
  let bottom = 0;
  for (let y = height - 1; y >= 0; y--) {
    if (!analyzeRow(pixels, y, width)) break;
    bottom = height - y;
  }

  // Scan from left
  let left = 0;
  for (let x = 0; x < width; x++) {
    if (!analyzeColumn(pixels, x, width, height)) break;
    left = x + 1;
  }

  // Scan from right
  let right = 0;
  for (let x = width - 1; x >= 0; x--) {
    if (!analyzeColumn(pixels, x, width, height)) break;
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

export async function trimWhiteBorders(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        // Draw original image
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // Get image data
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Detect borders
        const analysis = detectWhiteBorders(imageData);

        if (!analysis.shouldCrop) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        // Calculate crop dimensions
        const cropX = analysis.left;
        const cropY = analysis.top;
        const cropWidth = canvas.width - analysis.left - analysis.right;
        const cropHeight = canvas.height - analysis.top - analysis.bottom;

        // Create new canvas with cropped dimensions
        const croppedCanvas = document.createElement('canvas');
        const croppedCtx = croppedCanvas.getContext('2d');
        
        if (!croppedCtx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        croppedCanvas.width = cropWidth;
        croppedCanvas.height = cropHeight;

        // Draw cropped image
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

        // Convert to blob
        croppedCanvas.toBlob((blob) => {
          URL.revokeObjectURL(objectUrl);
          
          if (!blob) {
            resolve(file);
            return;
          }

          // Create new file with same name and type
          const croppedFile = new File([blob], file.name, {
            type: file.type,
            lastModified: Date.now(),
          });

          resolve(croppedFile);
        }, file.type, 0.95);

      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        console.warn('Failed to trim white borders:', error);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };

    img.src = objectUrl;
  });
}

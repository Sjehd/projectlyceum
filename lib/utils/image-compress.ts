export interface CompressedImageResult {
  file: File;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

const TARGET_WIDTH = 1200;
const TARGET_HEIGHT = 675; // Clean 16:9 Archive Card Ratio
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10MB raw limit before compression

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function compressThumbnailToWebP(
  inputFile: File
): Promise<CompressedImageResult> {
  if (!inputFile.type.startsWith("image/")) {
    throw new Error("Please select a valid image file (PNG, JPG, or WebP).");
  }

  if (inputFile.size > MAX_INPUT_BYTES) {
    throw new Error("Source image must be under 10MB.");
  }

  const sourceUrl = URL.createObjectURL(inputFile);

  try {
    const img = await loadImage(sourceUrl);

    const canvas = document.createElement("canvas");
    canvas.width = TARGET_WIDTH;
    canvas.height = TARGET_HEIGHT;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to initialize image compressor.");
    }

    // Fill obsidian backdrop in case of transparent PNGs
    ctx.fillStyle = "#0A0A0B";
    ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);

    // Center-crop (object-cover) to exact 16:9 ratio without stretching
    const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
    const sourceRatio = img.width / img.height;

    let sx = 0;
    let sy = 0;
    let sWidth = img.width;
    let sHeight = img.height;

    if (sourceRatio > targetRatio) {
      sWidth = img.height * targetRatio;
      sx = (img.width - sWidth) / 2;
    } else if (sourceRatio < targetRatio) {
      sHeight = img.width / targetRatio;
      sy = (img.height - sHeight) / 2;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      sx,
      sy,
      sWidth,
      sHeight,
      0,
      0,
      TARGET_WIDTH,
      TARGET_HEIGHT
    );

    // Try WebP first at quality 0.82, reduce if still above 180KB
    let blob = await canvasToBlob(canvas, "image/webp", 0.82);
    if (blob && blob.size > 180 * 1024) {
      blob = await canvasToBlob(canvas, "image/webp", 0.7);
    }

    // Fallback to JPEG if browser cannot encode WebP
    const mimeType =
      blob && blob.type === "image/webp" ? "image/webp" : "image/jpeg";
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", 0.82);
    }

    if (!blob) {
      throw new Error("Failed to compress image. Please try another file.");
    }

    if (blob.size > 2 * 1024 * 1024) {
      throw new Error("Compressed image exceeded 2MB storage limit.");
    }

    const ext = mimeType === "image/webp" ? "webp" : "jpg";
    const compressedFile = new File([blob], `thumbnail.${ext}`, {
      type: mimeType,
    });
    const previewUrl = URL.createObjectURL(compressedFile);

    return {
      file: compressedFile,
      previewUrl,
      originalSize: inputFile.size,
      compressedSize: compressedFile.size,
      width: TARGET_WIDTH,
      height: TARGET_HEIGHT,
    };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode the selected image."));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
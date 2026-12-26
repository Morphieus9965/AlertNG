/** Compress evidence photos to under ~200KB before upload — built for 2G uplinks. */

export interface CompressedImage {
  base64: string;
  dataUrl: string;
  sizeKB: number;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}

export async function compressImage(file: File, maxKB = 200): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) throw new Error('Only image files are supported');
  const img = await loadImage(file);
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  for (const q of [0.72, 0.6, 0.5, 0.4, 0.32]) {
    const dataUrl = canvas.toDataURL('image/jpeg', q);
    const sizeKB = Math.round(((dataUrl.length - 22) * 3) / 4 / 1024);
    if (sizeKB <= maxKB) {
      return { base64: dataUrl.split(',')[1], dataUrl, sizeKB };
    }
  }
  const dataUrl = canvas.toDataURL('image/jpeg', 0.28);
  return { base64: dataUrl.split(',')[1], dataUrl, sizeKB: Math.round(((dataUrl.length - 22) * 3) / 4 / 1024) };
}

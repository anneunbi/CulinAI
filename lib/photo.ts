import { FriendlyError } from './jobs';

export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp,image/gif';

const MAX_LENGTH = 900_000; // characters, about 650 KB of photo

async function load(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toJpeg(image: HTMLImageElement, longestSide: number, quality: number): string {
  const scale = Math.min(1, longestSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Shrinks a photo of any size to one the server accepts. */
export async function shrinkPhoto(file: File): Promise<string> {
  let image: HTMLImageElement;
  try {
    image = await load(file);
  } catch {
    throw new FriendlyError('We couldn’t open that file. Please use a JPG, PNG, WebP or GIF photo.');
  }
  for (const [side, quality] of [[1600, 0.82], [1280, 0.75], [1024, 0.65], [800, 0.5]]) {
    const data = toJpeg(image, side, quality);
    if (data.length <= MAX_LENGTH) return data;
  }
  throw new FriendlyError('We couldn’t shrink that photo enough to send it. Please try another one.');
}

/** A small copy of a recipe picture, so many fit in the browser's storage. */
export async function thumbnail(picture: Blob): Promise<string> {
  return toJpeg(await load(picture), 720, 0.72);
}

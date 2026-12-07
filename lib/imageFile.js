// Reads an image file as a JPEG/PNG data URL, downscaling large screenshots so uploads stay small.
export const MAX_IMAGE_CHARS = 2 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const load = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('That file could not be read as an image.'));
  img.src = src;
});

const readFile = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('That file could not be read.'));
  reader.readAsDataURL(file);
});

export async function fileToDataUrl(file, maxSide = 1600) {
  if (!TYPES.includes(file.type)) throw new Error('Only JPG, PNG or WebP images are allowed.');
  if (file.size > 15 * 1024 * 1024) throw new Error('That image is too large (15 MB maximum).');
  const original = await readFile(file);
  if (original.length <= 600 * 1024) return original;
  const img = await load(original);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  let out = canvas.toDataURL('image/jpeg', 0.82);
  if (out.length > MAX_IMAGE_CHARS) out = canvas.toDataURL('image/jpeg', 0.6);
  if (out.length > MAX_IMAGE_CHARS) throw new Error('That image is still too large. Try a smaller screenshot.');
  return out;
}

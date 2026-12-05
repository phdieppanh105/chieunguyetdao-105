export interface CompressedImage {
  dataUrl: string;
  mimeType: string;
}

const VALID_IMAGE_PREFIXES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];

export async function compressImageFile(
  file: File,
  options: {maxDimension: number; maxBytes: number} = {maxDimension: 1280, maxBytes: 550000},
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name)) {
    throw new Error('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP, GIF).');
  }

  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc hình ảnh từ thiết bị.'));
      el.src = imageUrl;
    });

    const scale = Math.min(1, options.maxDimension / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round((img.width || 1) * scale));
    const targetH = Math.max(1, Math.round((img.height || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý hình ảnh.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Try WebP first (small & crisp), fallback to JPEG if browser lacks WebP encoding
    let mimeType = 'image/webp';
    let dataUrl = canvas.toDataURL(mimeType, 0.86);
    if (!dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL(mimeType, 0.86);
    }

    let quality = 0.8;
    while (dataUrl.length > options.maxBytes && quality >= 0.35) {
      dataUrl = canvas.toDataURL(mimeType, quality);
      quality -= 0.1;
    }

    // If still too large, downscale dimensions further
    if (dataUrl.length > options.maxBytes) {
      const shrinkCanvas = document.createElement('canvas');
      shrinkCanvas.width = Math.max(1, Math.round(targetW * 0.65));
      shrinkCanvas.height = Math.max(1, Math.round(targetH * 0.65));
      const sCtx = shrinkCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(img, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
        dataUrl = shrinkCanvas.toDataURL('image/jpeg', 0.72);
        mimeType = 'image/jpeg';
      }
    }

    if (!VALID_IMAGE_PREFIXES.some((type) => dataUrl.startsWith(`data:${type};base64,`))) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL(mimeType, 0.75);
    }

    if (dataUrl.length > 820000) {
      throw new Error('Ảnh quá lớn sau khi nén. Vui lòng chọn ảnh có dung lượng nhỏ hơn.');
    }

    return {dataUrl, mimeType};
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

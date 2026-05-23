// Runs in a Web Worker — no access to DOM or window.
// Uses OffscreenCanvas + createImageBitmap so the main thread stays responsive.

self.onmessage = async function (e) {
  const { file, options } = e.data;
  const { targetW, targetH, format, quality, crop } = options;

  try {
    const bitmap = await createImageBitmap(file);
    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext("2d");

    if (crop) {
      ctx.drawImage(
        bitmap,
        crop.sx, crop.sy, crop.sw, crop.sh,
        0, 0, targetW, targetH
      );
    } else {
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    }

    bitmap.close(); // free GPU memory immediately

    const blob = await canvas.convertToBlob({ type: format, quality });
    self.postMessage({ blob, size: blob.size });
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};

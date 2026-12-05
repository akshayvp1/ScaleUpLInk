/**
 * Loads a (possibly cross-origin) image URL, crops it to "cover" a target
 * aspect ratio on an offscreen canvas, and returns a JPEG data URL that can be
 * embedded in the PDF without stretching.
 */
export const loadImageCover = (url: string, targetW: number, targetH: number): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const scale = 4; // render at higher density for crisp print quality
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(targetW * scale);
        canvas.height = Math.round(targetH * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        const imgRatio = img.width / img.height;
        const targetRatio = canvas.width / canvas.height;
        let drawW = canvas.width;
        let drawH = canvas.height;
        let offsetX = 0;
        let offsetY = 0;
        if (imgRatio > targetRatio) {
          drawW = drawH * imgRatio;
          offsetX = (canvas.width - drawW) / 2;
        } else {
          drawH = drawW / imgRatio;
          offsetY = (canvas.height - drawH) / 2;
        }
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        resolve(canvas.toDataURL("image/jpeg", 0.9));
      } catch (err) {
        reject(err as Error);
      }
    };
    img.onerror = () => reject(new Error("Failed to load event image"));
    img.src = url;
  });

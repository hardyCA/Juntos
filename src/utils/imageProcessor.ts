export interface ImageProcessOptions {
  removeBg: boolean;
  tolerance: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Imagen inválida"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  return Math.sqrt(
    (r1 - r2) * (r1 - r2) + (g1 - g2) * (g1 - g2) + (b1 - b2) * (b1 - b2)
  );
}

export function renderProcessedImage(
  img: HTMLImageElement,
  opts: ImageProcessOptions,
  size = 340
): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.clearRect(0, 0, size, size);

  const baseScale = Math.min(size / img.width, size / img.height);
  const scale = baseScale * opts.zoom;
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const dx = (size - drawW) / 2 + opts.offsetX;
  const dy = (size - drawH) / 2 + opts.offsetY;

  ctx.drawImage(img, dx, dy, drawW, drawH);

  if (!opts.removeBg) {
    return canvas.toDataURL("image/png");
  }

  const imageData = ctx.getImageData(0, 0, size, size);
  const d = imageData.data;

  // Find bounding box of opaque drawn pixels inside the canvas
  const xStart = Math.max(0, Math.floor(dx));
  const xEnd = Math.min(size - 1, Math.ceil(dx + drawW) - 1);
  const yStart = Math.max(0, Math.floor(dy));
  const yEnd = Math.min(size - 1, Math.ceil(dy + drawH) - 1);

  if (xEnd <= xStart || yEnd <= yStart) {
    return canvas.toDataURL("image/png");
  }

  // Sample the 4 corners of the drawn image (not empty canvas)
  const sampleCoords = [
    [xStart + 1, yStart + 1],
    [xEnd - 1, yStart + 1],
    [xStart + 1, yEnd - 1],
    [xEnd - 1, yEnd - 1],
  ];

  let refR = 0;
  let refG = 0;
  let refB = 0;
  let refCount = 0;
  for (const [sx, sy] of sampleCoords) {
    const cx = Math.max(0, Math.min(size - 1, sx));
    const cy = Math.max(0, Math.min(size - 1, sy));
    const p = (cy * size + cx) * 4;
    if (d[p + 3] > 20) {
      refR += d[p];
      refG += d[p + 1];
      refB += d[p + 2];
      refCount++;
    }
  }
  if (refCount === 0) return canvas.toDataURL("image/png");
  refR /= refCount;
  refG /= refCount;
  refB /= refCount;

  const visited = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;
  const tol = opts.tolerance;

  const matchesBg = (idx: number) => {
    const p = idx * 4;
    if (d[p + 3] <= 15) return true;
    return colorDist(d[p], d[p + 1], d[p + 2], refR, refG, refB) <= tol;
  };

  // Seed BFS from all 4 edges of the drawn image AND all 4 edges of the canvas
  const seed = (idx: number) => {
    if (!visited[idx] && matchesBg(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = xStart; x <= xEnd; x++) {
    seed(yStart * size + x);
    seed(yEnd * size + x);
  }
  for (let y = yStart; y <= yEnd; y++) {
    seed(y * size + xStart);
    seed(y * size + xEnd);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % size;
    const cy = (cur / size) | 0;
    d[cur * 4 + 3] = 0;

    if (cx > 0) seed(cur - 1);
    if (cx < size - 1) seed(cur + 1);
    if (cy > 0) seed(cur - size);
    if (cy < size - 1) seed(cur + size);
  }

  // Soft 1px edge feathering
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      if (visited[idx]) continue;
      if (
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - size] ||
        visited[idx + size]
      ) {
        const p = idx * 4;
        const dist = colorDist(d[p], d[p + 1], d[p + 2], refR, refG, refB);
        if (dist < tol + 24) {
          d[p + 3] = Math.max(0, Math.round(((dist - tol) / 24) * 255));
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

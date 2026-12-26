// Turns a photo into a receipt. Most photos need one reading. If the sums
// don't add up, it zooms in on the paper, fixes the contrast and tries again.
import { readCanvas, startEngine } from './ocr';
import { grade, parsePieces } from './receiptParser';

const READ_SIDE = 2400;

const box = (piece) => {
  const xs = piece.poly.map((p) => (Array.isArray(p) ? p[0] : p.x));
  const ys = piece.poly.map((p) => (Array.isArray(p) ? p[1] : p.y));
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

const average = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

// Stretch the greys so faint print turns dark and the paper turns white,
// judged area by area so a shadow across the paper doesn't matter.
const boostContrast = (canvas) => {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = canvas;
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round(width / 40));
  small.height = Math.max(1, Math.round(height / 40));
  const shrink = small.getContext('2d', { willReadFrequently: true });
  shrink.imageSmoothingQuality = 'high';
  shrink.drawImage(canvas, 0, 0, small.width, small.height);
  // Blown back up, the tiny copy is a map of the lighting with no text in it.
  const light = document.createElement('canvas');
  light.width = width;
  light.height = height;
  const enlarge = light.getContext('2d', { willReadFrequently: true });
  enlarge.imageSmoothingQuality = 'high';
  enlarge.drawImage(small, 0, 0, width, height);

  const image = context.getImageData(0, 0, width, height);
  const lighting = enlarge.getImageData(0, 0, width, height).data;
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const grey = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
    const paper = lighting[i] * 0.3 + lighting[i + 1] * 0.59 + lighting[i + 2] * 0.11;
    const value = 235 + ((grey - paper) / Math.max(paper, 24)) * 330;
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
  }
  context.putImageData(image, 0, 0);
};

// Draw part of the photo, turned by a number of quarter turns.
const draw = (photo, area, turns, boost) => {
  const w = area.right - area.left;
  const h = area.bottom - area.top;
  const scale = Math.min(boost ? 2.5 : 1, READ_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  canvas.width = turns % 2 ? ch : cw;
  canvas.height = turns % 2 ? cw : ch;
  const context = canvas.getContext('2d', { willReadFrequently: boost });
  context.imageSmoothingQuality = 'high';
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((turns * Math.PI) / 2);
  context.drawImage(photo, area.left, area.top, w, h, -cw / 2, -ch / 2, cw, ch);
  if (boost) boostContrast(canvas);
  return { canvas, scale };
};

const attempt = async (photo, area, turns, boost) => {
  const { canvas, scale } = draw(photo, area, turns, boost);
  const pieces = await readCanvas(canvas);
  const receipt = parsePieces(pieces);
  return { pieces, scale, turns, area, receipt, score: grade(receipt), clarity: average(pieces.map((p) => p.score)) };
};

// The part of the photo that has clear text in it, with a margin.
const textArea = (result, photo) => {
  const boxes = result.pieces.filter((p) => p.score > 0.5).map(box);
  if (boxes.length < 4 || result.turns !== 0) return null;
  const left = Math.min(...boxes.map((b) => b.left)) / result.scale;
  const right = Math.max(...boxes.map((b) => b.right)) / result.scale;
  const top = Math.min(...boxes.map((b) => b.top)) / result.scale;
  const bottom = Math.max(...boxes.map((b) => b.bottom)) / result.scale;
  const x = (right - left) * 0.08;
  const y = (bottom - top) * 0.05;
  return {
    left: Math.max(0, left - x),
    right: Math.min(photo.width, right + x),
    top: Math.max(0, top - y),
    bottom: Math.min(photo.height, bottom + y),
  };
};

const better = (a, b) => (b.score > a.score ? b : a);

// onStage is called with 'loading' (engine download), 'reading' and 'retrying'.
export const scanReceipt = async (file, onStage) => {
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    onStage('loading');
    await startEngine();
    onStage('reading');

    const whole = { left: 0, right: photo.width, top: 0, bottom: photo.height };
    let best = await attempt(photo, whole, 0, false);
    if (best.receipt.matches) return best.receipt;

    onStage('retrying');
    // Text boxes taller than they are wide mean the photo is on its side.
    // Very unclear text can mean it is upside down.
    const shapes = best.pieces.map(box).map((b) => (b.bottom - b.top) / (b.right - b.left));
    const sideways = shapes.length > 3 && shapes.filter((r) => r > 1.5).length > shapes.length / 2;
    const unclear = best.receipt.items.length === 0 || best.clarity < 0.6;
    if (sideways || unclear) {
      for (const turns of sideways ? [1, 3] : [2]) {
        const turned = await attempt(photo, whole, turns, false);
        best = turned.clarity > best.clarity + 0.1 || (sideways && best.turns === 0) ? turned : better(best, turned);
        if (best.receipt.matches) return best.receipt;
        if (best === turned && turned.clarity > 0.8) break;
      }
    }

    const area = textArea(best, photo) ?? whole;
    best = better(best, await attempt(photo, area, best.turns, true));
    if (!best.receipt.matches && area !== whole) best = better(best, await attempt(photo, area, best.turns, false));
    return { ...best.receipt, unclear: !best.receipt.matches && best.clarity < 0.85 };
  } finally {
    photo.close();
  }
};

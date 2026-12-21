import {imageFor} from './backgroundAssets.js';

// Keep a single framing rule for the editor, preview and video encoder.
// Crop anchors operate in source pixels, before the stage camera moves.
export function paintBackground(ctx, background, width, height) {
  const image = imageFor(background.id);
  if (!image?.naturalWidth || !image.naturalHeight) throw Error('The scene background is unavailable.');
  const w = image.naturalWidth, h = image.naturalHeight;
  const units = Math.min(w / width, h / height);
  const sw = Math.min(w, width * units), sh = Math.min(h, height * units);
  const sx = (w - sw) * (background.x / 100);
  const sy = (h - sh) * (background.y / 100);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  ctx.restore();
}

// The selected floor is a percentage of the wide shot's visible height.
// The stage is 300 logical units tall. Leave room for heads at low settings.
export function backgroundMark(background, width, row, column) {
  const floor = background.floor * 3;
  const x = width * (.5 + (column - 1) * [.24, .265, .295][row]);
  const y = row === 2 ? 289 : Math.max(row === 0 ? 190 : 231,
    floor + (300 - floor) * (row === 0 ? .21 : .54));
  return {x, y};
}

// Props and their drag handles share the same depth interval.
export function propRange(background) {
  const back = background ? background.floor * 3 + 12 : 201;
  return {back, span: 286 - back};
}

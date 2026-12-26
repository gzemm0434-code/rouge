import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as jpeg from 'jpeg-js';
import type {
  AvoidKey,
  ColorSeasonKey,
  ContrastLevel,
  LookAnalysisResult,
  LookStep,
  LookStyleKey,
  MakeupCategory,
  MakeupFinish,
  MetalKey,
  PaletteSwatch,
  ShadeKey,
  UndertoneAnalysisResult,
  UndertoneType,
} from '../types/rouge';

interface RGB {
  r: number;
  g: number;
  b: number;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function base64ToUint8Array(base64: string): Uint8Array {
  const cleaned = base64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').replace(/[^A-Za-z0-9+/=]/g, '');
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  const outputLength = Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
  const bytes = new Uint8Array(outputLength);

  const lookup = new Uint8Array(128);
  for (let i = 0; i < BASE64_CHARS.length; i++) {
    lookup[BASE64_CHARS.charCodeAt(i)] = i;
  }

  let byteIndex = 0;
  for (let i = 0; i < cleaned.length; i += 4) {
    const c1 = lookup[cleaned.charCodeAt(i)] ?? 0;
    const c2 = lookup[cleaned.charCodeAt(i + 1)] ?? 0;
    const c3 = cleaned.charCodeAt(i + 2) === 61 ? 0 : (lookup[cleaned.charCodeAt(i + 2)] ?? 0);
    const c4 = cleaned.charCodeAt(i + 3) === 61 ? 0 : (lookup[cleaned.charCodeAt(i + 3)] ?? 0);

    const triplet = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (byteIndex < outputLength) bytes[byteIndex++] = (triplet >> 16) & 0xff;
    if (byteIndex < outputLength) bytes[byteIndex++] = (triplet >> 8) & 0xff;
    if (byteIndex < outputLength) bytes[byteIndex++] = triplet & 0xff;
  }

  return bytes;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex({ r, g, b }: RGB): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => clampByte(v).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return { r: 168, g: 92, b: 108 };
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return { r: 168, g: 92, b: 108 };
  return { r, g, b };
}

function luminance({ r, g, b }: RGB): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function saturation({ r, g, b }: RGB): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function mixRgb(a: RGB, b: RGB, weightB: number): RGB {
  const wA = 1 - weightB;
  return {
    r: clampByte(a.r * wA + b.r * weightB),
    g: clampByte(a.g * wA + b.g * weightB),
    b: clampByte(a.b * wA + b.b * weightB),
  };
}

function isSkinToneYCbCr({ r, g, b }: RGB): boolean {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 45 && y < 238 && cb >= 77 && cb <= 130 && cr >= 131 && cr <= 178;
}

function sampleRegion(
  data: Uint8Array,
  width: number,
  height: number,
  x0Frac: number,
  x1Frac: number,
  y0Frac: number,
  y1Frac: number,
  preferChroma = false
): { avg: RGB; vibrant: RGB; specularRatio: number; variance: number } {
  const x0 = Math.max(0, Math.floor(width * x0Frac));
  const x1 = Math.min(width - 1, Math.floor(width * x1Frac));
  const y0 = Math.max(0, Math.floor(height * y0Frac));
  const y1 = Math.min(height - 1, Math.floor(height * y1Frac));

  let sr = 0;
  let sg = 0;
  let sb = 0;
  let vr = 0;
  let vg = 0;
  let vb = 0;
  let vWeight = 0;
  let count = 0;
  let specCount = 0;
  const lums: number[] = [];

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const idx = (y * width + x) * 4;
      const rgb = { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
      const lum = luminance(rgb);
      const sat = saturation(rgb);
      sr += rgb.r;
      sg += rgb.g;
      sb += rgb.b;
      lums.push(lum);
      count++;
      if (lum > 205) specCount++;
      if (preferChroma) {
        const w = 0.25 + sat * 3.0;
        vr += rgb.r * w;
        vg += rgb.g * w;
        vb += rgb.b * w;
        vWeight += w;
      }
    }
  }

  if (count === 0) {
    const fallback = { r: 156, g: 82, b: 96 };
    return { avg: fallback, vibrant: fallback, specularRatio: 0.04, variance: 20 };
  }

  const avg = { r: clampByte(sr / count), g: clampByte(sg / count), b: clampByte(sb / count) };
  const vibrant =
    preferChroma && vWeight > 0
      ? { r: clampByte(vr / vWeight), g: clampByte(vg / vWeight), b: clampByte(vb / vWeight) }
      : avg;

  const meanLum = lums.reduce((a, b) => a + b, 0) / lums.length;
  const variance = Math.sqrt(
    lums.reduce((acc, l) => acc + (l - meanLum) * (l - meanLum), 0) / lums.length
  );

  return {
    avg,
    vibrant,
    specularRatio: specCount / count,
    variance,
  };
}

async function decodeResizedImage(uri: string): Promise<jpeg.DecodedJpeg | null> {
  const attempts = [
    { width: 96, compress: 0.8 },
    { width: 64, compress: 0.65 },
  ];

  for (const attempt of attempts) {
    try {
      const resized = await manipulateAsync(
        uri,
        [{ resize: { width: attempt.width } }],
        { compress: attempt.compress, format: SaveFormat.JPEG, base64: true }
      );
      if (!resized.base64) continue;
      const raw = base64ToUint8Array(resized.base64);
      const decoded = jpeg.decode(raw, {
        useTArray: true,
        formatAsRGBA: true,
        tolerantDecoding: true,
      });
      if (decoded && decoded.width > 0 && decoded.height > 0 && decoded.data.length >= 4) {
        return decoded;
      }
    } catch {
      // retry with smaller target resolution
    }
  }

  return null;
}

function classifyWarmth(rgb: RGB): { undertone: UndertoneType; warmthScore: number } {
  const rbDiff = rgb.r - rgb.b;
  const greenBalance = rgb.g - (rgb.r * 0.52 + rgb.b * 0.48);
  const warmthScore = Math.max(-100, Math.min(100, Math.round(rbDiff * 1.15)));

  if (greenBalance > 5 && rbDiff > 8 && rbDiff < 58) {
    return { undertone: 'olive', warmthScore };
  }
  if (rbDiff >= 38) {
    return { undertone: 'warm', warmthScore };
  }
  if (rbDiff <= 14) {
    return { undertone: 'cool', warmthScore };
  }
  return { undertone: 'neutral', warmthScore };
}

function buildPaletteForUndertone(undertone: UndertoneType, contrast: ContrastLevel): {
  seasonKey: ColorSeasonKey;
  bestMetals: MetalKey[];
  avoidKeys: AvoidKey[];
  lipPalette: PaletteSwatch[];
  blushPalette: PaletteSwatch[];
  eyeshadowPalette: PaletteSwatch[];
  contourPalette: PaletteSwatch[];
} {
  if (undertone === 'warm') {
    return {
      seasonKey: contrast === 'high' ? 'warm_autumn' : 'warm_spring',
      bestMetals: ['gold', 'champagne_gold', 'antique_bronze'],
      avoidKeys: ['avoid_warm_1', 'avoid_warm_2'],
      lipPalette: [
        { id: 'w-lip-1', category: 'lip', finish: 'velvet', colorHex: '#A65446', shadeKey: 'shade_lip_terracotta', tipKey: 'tip_swatch_lip' },
        { id: 'w-lip-2', category: 'lip', finish: 'satin', colorHex: '#B66F58', shadeKey: 'shade_lip_cinnamon', tipKey: 'tip_swatch_lip' },
        { id: 'w-lip-3', category: 'lip', finish: 'glossy', colorHex: '#D07564', shadeKey: 'shade_lip_coral_tint', tipKey: 'tip_swatch_lip' },
        { id: 'w-lip-4', category: 'lip', finish: 'glossy', colorHex: '#C8927B', shadeKey: 'shade_lip_honey_nude', tipKey: 'tip_swatch_lip' },
      ],
      blushPalette: [
        { id: 'w-bl-1', category: 'blush', finish: 'dewy', colorHex: '#E09279', shadeKey: 'shade_blush_peach', tipKey: 'tip_swatch_blush' },
        { id: 'w-bl-2', category: 'blush', finish: 'matte', colorHex: '#C46C5B', shadeKey: 'shade_blush_terracotta', tipKey: 'tip_swatch_blush' },
        { id: 'w-bl-3', category: 'blush', finish: 'satin', colorHex: '#C87F7D', shadeKey: 'shade_blush_rosewood', tipKey: 'tip_swatch_blush' },
        { id: 'w-bl-4', category: 'highlighter_bronzer', finish: 'shimmer', colorHex: '#C79667', shadeKey: 'shade_glow_gold', tipKey: 'tip_glow_points' },
      ],
      eyeshadowPalette: [
        { id: 'w-ey-1', category: 'eyeshadow', finish: 'shimmer', colorHex: '#D8B394', shadeKey: 'shade_eye_champagne', tipKey: 'tip_swatch_eye' },
        { id: 'w-ey-2', category: 'eyeshadow', finish: 'shimmer', colorHex: '#9C6C48', shadeKey: 'shade_eye_bronze', tipKey: 'tip_swatch_eye' },
        { id: 'w-ey-3', category: 'eyeshadow', finish: 'velvet', colorHex: '#6F4B3E', shadeKey: 'shade_eye_cocoa', tipKey: 'tip_swatch_eye' },
        { id: 'w-ey-4', category: 'eye_liner_mascara', finish: 'matte', colorHex: '#3B241E', shadeKey: 'shade_liner_espresso', tipKey: 'tip_liner_tightline' },
      ],
      contourPalette: [
        { id: 'w-ct-1', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#8F6F5B', shadeKey: 'shade_contour_warm_sculpt', tipKey: 'tip_swatch_contour' },
        { id: 'w-ct-2', category: 'highlighter_bronzer', finish: 'velvet', colorHex: '#967D70', shadeKey: 'shade_contour_soft_taupe', tipKey: 'tip_swatch_contour' },
        { id: 'w-ct-3', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#6D4E3D', shadeKey: 'shade_contour_deep_sculpt', tipKey: 'tip_swatch_contour' },
        { id: 'w-ct-4', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#A39389', shadeKey: 'shade_contour_cool_ash', tipKey: 'tip_swatch_contour' },
      ],
    };
  }

  if (undertone === 'cool') {
    return {
      seasonKey: contrast === 'high' ? 'cool_winter' : 'cool_summer',
      bestMetals: ['silver', 'white_gold', 'rose_gold'],
      avoidKeys: ['avoid_cool_1', 'avoid_cool_2'],
      lipPalette: [
        { id: 'c-lip-1', category: 'lip', finish: 'velvet', colorHex: '#8E2D45', shadeKey: 'shade_lip_velvet_berry', tipKey: 'tip_swatch_lip' },
        { id: 'c-lip-2', category: 'lip', finish: 'satin', colorHex: '#A62D3B', shadeKey: 'shade_lip_cherry', tipKey: 'tip_swatch_lip' },
        { id: 'c-lip-3', category: 'lip', finish: 'satin', colorHex: '#A46F81', shadeKey: 'shade_lip_mauve_silk', tipKey: 'tip_swatch_lip' },
        { id: 'c-lip-4', category: 'lip', finish: 'matte', colorHex: '#7A2237', shadeKey: 'shade_lip_garnet', tipKey: 'tip_swatch_lip' },
      ],
      blushPalette: [
        { id: 'c-bl-1', category: 'blush', finish: 'satin', colorHex: '#B66F83', shadeKey: 'shade_blush_mauve', tipKey: 'tip_swatch_blush' },
        { id: 'c-bl-2', category: 'blush', finish: 'dewy', colorHex: '#9C4861', shadeKey: 'shade_blush_berry', tipKey: 'tip_swatch_blush' },
        { id: 'c-bl-3', category: 'blush', finish: 'satin', colorHex: '#C27E85', shadeKey: 'shade_blush_rosewood', tipKey: 'tip_swatch_blush' },
        { id: 'c-bl-4', category: 'highlighter_bronzer', finish: 'shimmer', colorHex: '#ECDDE0', shadeKey: 'shade_glow_pearl', tipKey: 'tip_glow_points' },
      ],
      eyeshadowPalette: [
        { id: 'c-ey-1', category: 'eyeshadow', finish: 'shimmer', colorHex: '#D8C5CA', shadeKey: 'shade_eye_champagne', tipKey: 'tip_swatch_eye' },
        { id: 'c-ey-2', category: 'eyeshadow', finish: 'matte', colorHex: '#8E7D82', shadeKey: 'shade_eye_taupe', tipKey: 'tip_swatch_eye' },
        { id: 'c-ey-3', category: 'eyeshadow', finish: 'velvet', colorHex: '#5E3849', shadeKey: 'shade_eye_plum', tipKey: 'tip_swatch_eye' },
        { id: 'c-ey-4', category: 'eyeshadow', finish: 'matte', colorHex: '#4E4F59', shadeKey: 'shade_eye_slate', tipKey: 'tip_swatch_eye' },
      ],
      contourPalette: [
        { id: 'c-ct-1', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#9D8D86', shadeKey: 'shade_contour_cool_ash', tipKey: 'tip_swatch_contour' },
        { id: 'c-ct-2', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#8F7A72', shadeKey: 'shade_contour_soft_taupe', tipKey: 'tip_swatch_contour' },
        { id: 'c-ct-3', category: 'highlighter_bronzer', finish: 'velvet', colorHex: '#644A42', shadeKey: 'shade_contour_deep_sculpt', tipKey: 'tip_swatch_contour' },
        { id: 'c-ct-4', category: 'highlighter_bronzer', finish: 'velvet', colorHex: '#836455', shadeKey: 'shade_contour_warm_sculpt', tipKey: 'tip_swatch_contour' },
      ],
    };
  }

  if (undertone === 'olive') {
    return {
      seasonKey: contrast === 'high' ? 'olive_deep' : 'olive_soft',
      bestMetals: ['champagne_gold', 'antique_bronze', 'rose_gold'],
      avoidKeys: ['avoid_olive_1', 'avoid_olive_2'],
      lipPalette: [
        { id: 'o-lip-1', category: 'lip', finish: 'velvet', colorHex: '#7A303E', shadeKey: 'shade_lip_fig', tipKey: 'tip_swatch_lip' },
        { id: 'o-lip-2', category: 'lip', finish: 'satin', colorHex: '#9C5C59', shadeKey: 'shade_lip_rose_nude', tipKey: 'tip_swatch_lip' },
        { id: 'o-lip-3', category: 'lip', finish: 'matte', colorHex: '#A05248', shadeKey: 'shade_lip_terracotta', tipKey: 'tip_swatch_lip' },
        { id: 'o-lip-4', category: 'lip', finish: 'glossy', colorHex: '#9E6E78', shadeKey: 'shade_lip_mauve_silk', tipKey: 'tip_swatch_lip' },
      ],
      blushPalette: [
        { id: 'o-bl-1', category: 'blush', finish: 'satin', colorHex: '#B66F6D', shadeKey: 'shade_blush_rosewood', tipKey: 'tip_swatch_blush' },
        { id: 'o-bl-2', category: 'blush', finish: 'matte', colorHex: '#984A58', shadeKey: 'shade_blush_berry', tipKey: 'tip_swatch_blush' },
        { id: 'o-bl-3', category: 'blush', finish: 'dewy', colorHex: '#BC715E', shadeKey: 'shade_blush_terracotta', tipKey: 'tip_swatch_blush' },
        { id: 'o-bl-4', category: 'highlighter_bronzer', finish: 'shimmer', colorHex: '#D8B79A', shadeKey: 'shade_glow_champagne', tipKey: 'tip_glow_points' },
      ],
      eyeshadowPalette: [
        { id: 'o-ey-1', category: 'eyeshadow', finish: 'shimmer', colorHex: '#C9A483', shadeKey: 'shade_eye_bronze', tipKey: 'tip_swatch_eye' },
        { id: 'o-ey-2', category: 'eyeshadow', finish: 'matte', colorHex: '#7E6A60', shadeKey: 'shade_eye_taupe', tipKey: 'tip_swatch_eye' },
        { id: 'o-ey-3', category: 'eyeshadow', finish: 'velvet', colorHex: '#5B3942', shadeKey: 'shade_eye_plum', tipKey: 'tip_swatch_eye' },
        { id: 'o-ey-4', category: 'eye_liner_mascara', finish: 'matte', colorHex: '#3A231E', shadeKey: 'shade_liner_espresso', tipKey: 'tip_liner_tightline' },
      ],
      contourPalette: [
        { id: 'o-ct-1', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#8E7B6E', shadeKey: 'shade_contour_soft_taupe', tipKey: 'tip_swatch_contour' },
        { id: 'o-ct-2', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#95887D', shadeKey: 'shade_contour_cool_ash', tipKey: 'tip_swatch_contour' },
        { id: 'o-ct-3', category: 'highlighter_bronzer', finish: 'velvet', colorHex: '#7A5C48', shadeKey: 'shade_contour_warm_sculpt', tipKey: 'tip_swatch_contour' },
        { id: 'o-ct-4', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#5D4336', shadeKey: 'shade_contour_deep_sculpt', tipKey: 'tip_swatch_contour' },
      ],
    };
  }

  return {
    seasonKey: contrast === 'high' ? 'neutral_bright' : 'neutral_soft',
    bestMetals: ['rose_gold', 'champagne_gold', 'silver'],
    avoidKeys: ['avoid_neutral_1', 'avoid_neutral_2'],
    lipPalette: [
      { id: 'n-lip-1', category: 'lip', finish: 'satin', colorHex: '#AD696A', shadeKey: 'shade_lip_rose_nude', tipKey: 'tip_swatch_lip' },
      { id: 'n-lip-2', category: 'lip', finish: 'velvet', colorHex: '#7F2E3E', shadeKey: 'shade_lip_velvet_berry', tipKey: 'tip_swatch_lip' },
      { id: 'n-lip-3', category: 'lip', finish: 'glossy', colorHex: '#C48A7A', shadeKey: 'shade_lip_honey_nude', tipKey: 'tip_swatch_lip' },
      { id: 'n-lip-4', category: 'lip', finish: 'satin', colorHex: '#A66A78', shadeKey: 'shade_lip_mauve_silk', tipKey: 'tip_swatch_lip' },
    ],
    blushPalette: [
      { id: 'n-bl-1', category: 'blush', finish: 'satin', colorHex: '#C98382', shadeKey: 'shade_blush_rosewood', tipKey: 'tip_swatch_blush' },
      { id: 'n-bl-2', category: 'blush', finish: 'dewy', colorHex: '#DC9987', shadeKey: 'shade_blush_peach', tipKey: 'tip_swatch_blush' },
      { id: 'n-bl-3', category: 'blush', finish: 'satin', colorHex: '#AE6F81', shadeKey: 'shade_blush_mauve', tipKey: 'tip_swatch_blush' },
      { id: 'n-bl-4', category: 'highlighter_bronzer', finish: 'shimmer', colorHex: '#E5C6B2', shadeKey: 'shade_glow_champagne', tipKey: 'tip_glow_points' },
    ],
    eyeshadowPalette: [
      { id: 'n-ey-1', category: 'eyeshadow', finish: 'shimmer', colorHex: '#E0C3AE', shadeKey: 'shade_eye_champagne', tipKey: 'tip_swatch_eye' },
      { id: 'n-ey-2', category: 'eyeshadow', finish: 'matte', colorHex: '#8E756B', shadeKey: 'shade_eye_taupe', tipKey: 'tip_swatch_eye' },
      { id: 'n-ey-3', category: 'eyeshadow', finish: 'velvet', colorHex: '#6A4741', shadeKey: 'shade_eye_cocoa', tipKey: 'tip_swatch_eye' },
      { id: 'n-ey-4', category: 'eyeshadow', finish: 'shimmer', colorHex: '#9C735B', shadeKey: 'shade_eye_bronze', tipKey: 'tip_swatch_eye' },
    ],
    contourPalette: [
      { id: 'n-ct-1', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#917A6E', shadeKey: 'shade_contour_soft_taupe', tipKey: 'tip_swatch_contour' },
      { id: 'n-ct-2', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#9B8C84', shadeKey: 'shade_contour_cool_ash', tipKey: 'tip_swatch_contour' },
      { id: 'n-ct-3', category: 'highlighter_bronzer', finish: 'velvet', colorHex: '#836250', shadeKey: 'shade_contour_warm_sculpt', tipKey: 'tip_swatch_contour' },
      { id: 'n-ct-4', category: 'highlighter_bronzer', finish: 'matte', colorHex: '#614539', shadeKey: 'shade_contour_deep_sculpt', tipKey: 'tip_swatch_contour' },
    ],
  };
}

function makeStep(
  id: string,
  category: MakeupCategory,
  finish: MakeupFinish,
  colorHex: string,
  shadeKey: ShadeKey,
  tipKey: LookStep['tipKey']
): LookStep {
  return { id, category, finish, colorHex, shadeKey, tipKey };
}

function colorDistanceRgb(a: RGB, b: RGB): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l };
  }

  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h = 0;
  if (max === rn) {
    h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
  } else if (max === gn) {
    h = ((bn - rn) / delta + 2) * 60;
  } else {
    h = ((rn - gn) / delta + 4) * 60;
  }
  return { h, s, l };
}

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function subBox(face: Box, fx0: number, fx1: number, fy0: number, fy1: number): Box {
  const fw = face.x1 - face.x0;
  const fh = face.y1 - face.y0;
  return {
    x0: face.x0 + fw * fx0,
    x1: face.x0 + fw * fx1,
    y0: face.y0 + fh * fy0,
    y1: face.y0 + fh * fy1,
  };
}

function pixelAt(data: Uint8Array, width: number, x: number, y: number): RGB {
  const idx = (y * width + x) * 4;
  return { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
}

function forEachPixelInBox(
  width: number,
  height: number,
  box: Box,
  cb: (x: number, y: number) => void
): void {
  const x0 = Math.max(0, Math.floor(width * box.x0));
  const x1 = Math.min(width - 1, Math.floor(width * box.x1));
  const y0 = Math.max(0, Math.floor(height * box.y0));
  const y1 = Math.min(height - 1, Math.floor(height * box.y1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      cb(x, y);
    }
  }
}

function detectFaceBounds(data: Uint8Array, width: number, height: number): Box {
  const xs: number[] = [];
  const ys: number[] = [];

  forEachPixelInBox(width, height, { x0: 0.06, x1: 0.94, y0: 0.04, y1: 0.96 }, (x, y) => {
    const rgb = pixelAt(data, width, x, y);
    if (isSkinToneYCbCr(rgb)) {
      xs.push(x / width);
      ys.push(y / height);
    }
  });

  if (xs.length >= Math.max(24, width * height * 0.06)) {
    xs.sort((a, b) => a - b);
    ys.sort((a, b) => a - b);
    let x0 = xs[Math.floor(xs.length * 0.1)] ?? 0.18;
    let x1 = xs[Math.floor(xs.length * 0.9)] ?? 0.82;
    let y0 = ys[Math.floor(ys.length * 0.08)] ?? 0.12;
    let y1 = ys[Math.floor(ys.length * 0.92)] ?? 0.88;

    const minW = 0.36;
    const minH = 0.42;
    if (x1 - x0 < minW) {
      const cx = (x0 + x1) / 2;
      x0 = Math.max(0.05, cx - minW / 2);
      x1 = Math.min(0.95, cx + minW / 2);
    }
    if (y1 - y0 < minH) {
      const cy = (y0 + y1) / 2;
      y0 = Math.max(0.04, cy - minH / 2);
      y1 = Math.min(0.96, cy + minH / 2);
    }
    return { x0, x1, y0, y1 };
  }

  return { x0: 0.18, x1: 0.82, y0: 0.12, y1: 0.88 };
}

function meanRgb(pixels: RGB[], fallback: RGB): RGB {
  if (pixels.length === 0) return fallback;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const px of pixels) {
    r += px.r;
    g += px.g;
    b += px.b;
  }
  return {
    r: clampByte(r / pixels.length),
    g: clampByte(g / pixels.length),
    b: clampByte(b / pixels.length),
  };
}

function classifyLipShade(lipRgb: RGB, finish: MakeupFinish): ShadeKey {
  const { h, s, l } = rgbToHsl(lipRgb);
  const rb = lipRgb.r - lipRgb.b;

  if (l < 0.31 && (h >= 315 || h <= 22)) {
    if (rb >= 45 && s >= 0.36) return 'shade_lip_garnet';
    if (h >= 305 && h <= 348) return 'shade_lip_velvet_berry';
    return 'shade_lip_fig';
  }
  if (finish === 'glossy' && ((s < 0.30 && l >= 0.48) || (h >= 16 && h <= 45 && s < 0.46 && l >= 0.46))) {
    return 'shade_lip_honey_nude';
  }
  if (s >= 0.48 && (h >= 344 || h <= 14) && l >= 0.28 && l <= 0.58) {
    return 'shade_lip_cherry';
  }
  if (h >= 10 && h <= 32 && s >= 0.42 && l >= 0.46) {
    return 'shade_lip_coral_tint';
  }
  if (h >= 6 && h <= 29 && s >= 0.28 && l < 0.52) {
    return 'shade_lip_terracotta';
  }
  if (h >= 18 && h <= 44 && l >= 0.34) {
    return 'shade_lip_cinnamon';
  }
  if (h >= 295 && h < 342 && s >= 0.20) {
    return l < 0.44 ? 'shade_lip_velvet_berry' : 'shade_lip_mauve_silk';
  }
  if ((h >= 336 || h <= 12) && s < 0.48) {
    return 'shade_lip_rose_nude';
  }
  if (l < 0.42) {
    return 'shade_lip_fig';
  }
  return 'shade_lip_honey_nude';
}

function classifyBlushShade(cheekRgb: RGB): ShadeKey {
  const { h, l } = rgbToHsl(cheekRgb);
  if (h >= 12 && h <= 39 && l >= 0.52) return 'shade_blush_peach';
  if (h >= 8 && h <= 34 && l < 0.52) return 'shade_blush_terracotta';
  if (h >= 292 && h < 336 && l >= 0.47) return 'shade_blush_mauve';
  if ((h >= 304 || h <= 12) && l < 0.46) return 'shade_blush_berry';
  return 'shade_blush_rosewood';
}

function classifyEyeShade(eyeRgb: RGB, shimmerRatio: number): ShadeKey {
  const { h, s, l } = rgbToHsl(eyeRgb);
  if (l >= 0.62 || (shimmerRatio > 0.14 && l >= 0.52 && s < 0.42)) {
    return 'shade_eye_champagne';
  }
  if (s < 0.16 && l < 0.52) {
    return 'shade_eye_slate';
  }
  if (h >= 272 && h <= 346 && s >= 0.15) {
    return 'shade_eye_plum';
  }
  if (h >= 16 && h <= 48 && s >= 0.28 && l >= 0.34) {
    return 'shade_eye_bronze';
  }
  if (l < 0.35) {
    return 'shade_eye_cocoa';
  }
  return 'shade_eye_taupe';
}

function classifyContourShade(
  contourRgb: RGB,
  skinRgb: RGB,
  undertone: UndertoneType
): ShadeKey {
  const l = rgbToHsl(contourRgb).l;
  const skinL = rgbToHsl(skinRgb).l;
  if (l < 0.30 || skinL < 0.42) return 'shade_contour_deep_sculpt';
  if (undertone === 'cool' && contourRgb.r - contourRgb.b < 32) {
    return 'shade_contour_cool_ash';
  }
  if (undertone === 'warm' || contourRgb.r - contourRgb.b >= 42) {
    return 'shade_contour_warm_sculpt';
  }
  return 'shade_contour_soft_taupe';
}

function classifyGlowShade(glowRgb: RGB, undertone: UndertoneType): ShadeKey {
  if (undertone === 'cool' || glowRgb.r - glowRgb.b < 18) {
    return 'shade_glow_pearl';
  }
  if (undertone === 'warm' || glowRgb.r - glowRgb.b >= 36) {
    return 'shade_glow_gold';
  }
  return 'shade_glow_champagne';
}

interface LookMetrics {
  skinRgb: RGB;
  skinLum: number;
  baseSpecRatio: number;
  baseVariance: number;
  eyePigment: RGB;
  eyeDelta: number;
  eyeDarkRatio: number;
  eyeStrongBlackRatio: number;
  eyeShimmerRatio: number;
  cheekPigment: RGB;
  cheekRedDelta: number;
  cheekColorDelta: number;
  contourRgb: RGB;
  contourCount: number;
  contourDepthDrop: number;
  glowRgb: RGB;
  glowSpecRatio: number;
  lipPigment: RGB;
  lipDelta: number;
  lipSpecRatio: number;
}

function buildLookFromMetrics(
  imageUri: string | undefined,
  metrics: LookMetrics
): LookAnalysisResult {
  const {
    skinRgb,
    skinLum,
    baseSpecRatio,
    baseVariance,
    eyePigment,
    eyeDelta,
    eyeDarkRatio,
    eyeStrongBlackRatio,
    eyeShimmerRatio,
    cheekPigment,
    cheekRedDelta,
    cheekColorDelta,
    contourRgb,
    contourCount,
    contourDepthDrop,
    glowRgb,
    glowSpecRatio,
    lipPigment,
    lipDelta,
    lipSpecRatio,
  } = metrics;

  const { undertone } = classifyWarmth(skinRgb);
  const overallFinish: MakeupFinish =
    baseSpecRatio > 0.14 || glowSpecRatio > 0.18
      ? 'dewy'
      : baseSpecRatio > 0.07 || lipSpecRatio > 0.10
      ? 'satin'
      : baseVariance < 24
      ? 'matte'
      : 'velvet';

  const lipFinish: MakeupFinish =
    lipSpecRatio > 0.08
      ? 'glossy'
      : overallFinish === 'matte' && lipSpecRatio < 0.03
      ? 'matte'
      : lipDelta > 52 && lipSpecRatio < 0.05
      ? 'velvet'
      : 'satin';

  const lipShade = classifyLipShade(lipPigment, lipFinish);
  const blushShade = classifyBlushShade(cheekPigment);
  const eyeShade = classifyEyeShade(eyePigment, eyeShimmerRatio);
  const glowShade = classifyGlowShade(glowRgb, undertone);
  const contourShade = classifyContourShade(contourRgb, skinRgb, undertone);

  const eyeLum = luminance(eyePigment);
  const lipLum = luminance(lipPigment);
  const hasEyeshadow =
    eyeDelta > 26 ||
    eyeShimmerRatio > 0.08 ||
    (eyeDarkRatio > 0.18 && eyeDelta > 18);
  const hasLinerMascara = eyeDarkRatio > 0.06 || eyeStrongBlackRatio > 0.025;
  const hasBlush =
    cheekRedDelta > 6 ||
    (cheekColorDelta > 22 && saturation(cheekPigment) > saturation(skinRgb) + 0.04);
  const hasContour =
    contourCount >= 6 &&
    contourDepthDrop >= 22 &&
    contourDepthDrop <= 118 &&
    saturation(contourRgb) < 0.62;
  const hasHighlighter = glowSpecRatio >= 0.07 || baseSpecRatio >= 0.13;

  let lookStyleKey: LookStyleKey = 'mocha_satin';
  if (
    lipShade === 'shade_lip_velvet_berry' ||
    lipShade === 'shade_lip_garnet' ||
    (eyeShade === 'shade_eye_plum' && lipLum < 110)
  ) {
    lookStyleKey =
      eyeShade === 'shade_eye_cocoa' || undertone === 'warm'
        ? 'berry_espresso'
        : 'velvet_burgundy';
  } else if (
    (lipShade === 'shade_lip_fig' || eyeShade === 'shade_eye_cocoa') &&
    lipLum < 120
  ) {
    lookStyleKey = 'berry_espresso';
  } else if (
    eyeShade === 'shade_eye_bronze' ||
    blushShade === 'shade_blush_terracotta' ||
    lipShade === 'shade_lip_terracotta' ||
    lipShade === 'shade_lip_coral_tint' ||
    (undertone === 'warm' && cheekRedDelta > 5)
  ) {
    lookStyleKey = 'sunkissed_bronze';
  } else if (
    overallFinish === 'dewy' &&
    (eyeShade === 'shade_eye_champagne' || lipShade === 'shade_lip_honey_nude' || lipFinish === 'glossy')
  ) {
    lookStyleKey = 'champagne_editorial';
  } else if (
    blushShade === 'shade_blush_mauve' ||
    blushShade === 'shade_blush_rosewood' ||
    lipShade === 'shade_lip_rose_nude' ||
    lipShade === 'shade_lip_mauve_silk' ||
    lipShade === 'shade_lip_cherry' ||
    undertone === 'cool'
  ) {
    lookStyleKey = 'soft_rose_glow';
  }

  const baseHex = rgbToHex(skinRgb);
  const blushHex = rgbToHex(cheekPigment);
  const eyeHex = rgbToHex(eyePigment);
  const lipHex = rgbToHex(lipPigment);
  const contourHex = rgbToHex(contourRgb);
  const glowHex =
    glowShade === 'shade_glow_pearl'
      ? rgbToHex(mixRgb(glowRgb, { r: 238, g: 226, b: 230 }, 0.35))
      : glowShade === 'shade_glow_gold'
      ? rgbToHex(mixRgb(glowRgb, { r: 214, g: 170, b: 122 }, 0.35))
      : rgbToHex(mixRgb(glowRgb, { r: 236, g: 210, b: 186 }, 0.35));

  const useObsidianLiner = eyeStrongBlackRatio >= 0.045 || eyeLum < Math.min(92, skinLum * 0.56);
  const linerHex = useObsidianLiner ? '#23181A' : '#3E2822';

  const steps: LookStep[] = [
    makeStep(
      'step-base',
      'base',
      overallFinish === 'dewy' ? 'dewy' : 'velvet',
      baseHex,
      overallFinish === 'dewy' ? 'shade_base_luminous' : 'shade_base_velvet',
      overallFinish === 'dewy' ? 'tip_base_dewy' : 'tip_base_velvet'
    ),
  ];

  if (hasBlush) {
    steps.push(
      makeStep(
        'step-blush',
        'blush',
        overallFinish === 'dewy' ? 'dewy' : overallFinish === 'matte' ? 'matte' : 'satin',
        blushHex,
        blushShade,
        lookStyleKey === 'soft_rose_glow' ? 'tip_blush_drape' : 'tip_blush_high'
      )
    );
  }

  if (hasEyeshadow) {
    steps.push(
      makeStep(
        'step-eye',
        'eyeshadow',
        eyeShimmerRatio > 0.1 || eyeShade === 'shade_eye_champagne' || eyeShade === 'shade_eye_bronze'
          ? 'shimmer'
          : eyeLum < 105
          ? 'velvet'
          : 'matte',
        eyeHex,
        eyeShade,
        eyeLum < 105 || eyeDarkRatio > 0.16 ? 'tip_eye_smoke' : 'tip_eye_soft'
      )
    );
  }

  if (hasLinerMascara) {
    steps.push(
      makeStep(
        'step-liner',
        'eye_liner_mascara',
        'matte',
        linerHex,
        useObsidianLiner ? 'shade_liner_obsidian' : 'shade_liner_espresso',
        'tip_liner_tightline'
      )
    );
  }

  steps.push(
    makeStep(
      'step-lip',
      'lip',
      lipFinish,
      lipHex,
      lipShade,
      lipFinish === 'glossy' ? 'tip_lip_gloss' : 'tip_lip_blur'
    )
  );

  if (hasContour) {
    steps.push(
      makeStep(
        'step-contour',
        'highlighter_bronzer',
        overallFinish === 'matte' ? 'matte' : 'velvet',
        contourHex,
        contourShade,
        'tip_swatch_contour'
      )
    );
  }

  if (hasHighlighter) {
    steps.push(
      makeStep(
        'step-glow',
        'highlighter_bronzer',
        glowShade === 'shade_glow_gold' && overallFinish !== 'dewy' ? 'satin' : 'shimmer',
        glowHex,
        glowShade,
        'tip_glow_points'
      )
    );
  }

  // Ensure every valid look includes at least 3 actionable steps (e.g. lash/liner definition)
  if (steps.length < 3) {
    steps.splice(
      1,
      0,
      makeStep(
        'step-liner',
        'eye_liner_mascara',
        'matte',
        linerHex,
        useObsidianLiner ? 'shade_liner_obsidian' : 'shade_liner_espresso',
        'tip_liner_tightline'
      )
    );
  }

  const paletteCandidates = [lipHex, blushHex, eyeHex, contourHex, baseHex, glowHex];
  const paletteHexes: string[] = [];
  for (const hex of [
    ...steps.map((s) => s.colorHex).filter((_, i) => i !== steps.findIndex((x) => x.id === 'step-liner')),
    ...paletteCandidates,
  ]) {
    if (!paletteHexes.includes(hex)) {
      paletteHexes.push(hex);
    }
    if (paletteHexes.length === 5) break;
  }

  return {
    id: `look_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: 'look',
    createdAt: new Date().toISOString(),
    imageUri,
    lookStyleKey,
    overallFinish,
    undertoneHint: undertone,
    paletteHexes,
    steps,
  };
}

export function analyzeLookFromDecoded(
  decoded: { width: number; height: number; data: Uint8Array },
  imageUri?: string
): LookAnalysisResult {
  const { data, width, height } = decoded;
  const face = detectFaceBounds(data, width, height);

  // 1. Skin baseline from forehead & inner cheeks (excluding glare & shadows)
  const skinBoxes = [
    subBox(face, 0.34, 0.66, 0.08, 0.22),
    subBox(face, 0.28, 0.43, 0.44, 0.57),
    subBox(face, 0.57, 0.72, 0.44, 0.57),
  ];
  const skinSamples: RGB[] = [];
  const allBaseLums: number[] = [];
  let baseSpecCount = 0;
  let baseTotal = 0;

  for (const box of skinBoxes) {
    forEachPixelInBox(width, height, box, (x, y) => {
      const rgb = pixelAt(data, width, x, y);
      const lum = luminance(rgb);
      allBaseLums.push(lum);
      baseTotal++;
      if (lum > 208) baseSpecCount++;
      if (lum >= 38 && lum <= 232 && isSkinToneYCbCr(rgb)) {
        skinSamples.push(rgb);
      }
    });
  }

  const fallbackCenter = sampleRegion(data, width, height, 0.30, 0.70, 0.28, 0.70, false);
  const skinRgb = meanRgb(skinSamples, fallbackCenter.avg);
  const skinLum = luminance(skinRgb);
  const skinRG = skinRgb.r - skinRgb.g;
  const baseSpecRatio = baseTotal > 0 ? baseSpecCount / baseTotal : fallbackCenter.specularRatio;
  const baseMeanLum =
    allBaseLums.length > 0
      ? allBaseLums.reduce((a, b) => a + b, 0) / allBaseLums.length
      : skinLum;
  const baseVariance =
    allBaseLums.length > 0
      ? Math.sqrt(
          allBaseLums.reduce((acc, l) => acc + (l - baseMeanLum) * (l - baseMeanLum), 0) /
            allBaseLums.length
        )
      : fallbackCenter.variance;

  // 2. Eye & Lid analysis (both eyes)
  const eyeBoxes = [
    subBox(face, 0.16, 0.44, 0.20, 0.43),
    subBox(face, 0.56, 0.84, 0.20, 0.43),
  ];
  let eyeTotal = 0;
  let eyeDarkCount = 0;
  let eyeStrongBlackCount = 0;
  let eyeShimmerCount = 0;
  let er = 0;
  let eg = 0;
  let eb = 0;
  let eWeight = 0;

  for (const box of eyeBoxes) {
    forEachPixelInBox(width, height, box, (x, y) => {
      const rgb = pixelAt(data, width, x, y);
      const lum = luminance(rgb);
      eyeTotal++;
      if (lum < Math.max(40, skinLum * 0.48)) eyeDarkCount++;
      if (lum < 48) eyeStrongBlackCount++;
      if (lum > Math.min(238, skinLum + 32)) eyeShimmerCount++;

      // Exclude deep lash/pupil black & specular blowout when sampling eyeshadow hue
      if (lum >= Math.max(42, skinLum * 0.30) && lum <= 236) {
        const dist = colorDistanceRgb(rgb, skinRgb);
        const sat = saturation(rgb);
        const w = 0.2 + dist * 0.08 + sat * 2.8;
        er += rgb.r * w;
        eg += rgb.g * w;
        eb += rgb.b * w;
        eWeight += w;
      }
    });
  }

  const eyePigment: RGB =
    eWeight > 0
      ? { r: clampByte(er / eWeight), g: clampByte(eg / eWeight), b: clampByte(eb / eWeight) }
      : skinRgb;
  const eyeDelta = colorDistanceRgb(eyePigment, skinRgb);
  const eyeDarkRatio = eyeTotal > 0 ? eyeDarkCount / eyeTotal : 0;
  const eyeStrongBlackRatio = eyeTotal > 0 ? eyeStrongBlackCount / eyeTotal : 0;
  const eyeShimmerRatio = eyeTotal > 0 ? eyeShimmerCount / eyeTotal : 0;

  // 3. Cheek / Blush analysis (left & right apples/upper cheeks)
  const cheekBoxes = [
    subBox(face, 0.13, 0.36, 0.43, 0.64),
    subBox(face, 0.64, 0.87, 0.43, 0.64),
  ];
  let cr = 0;
  let cg = 0;
  let cb = 0;
  let cWeight = 0;
  for (const box of cheekBoxes) {
    forEachPixelInBox(width, height, box, (x, y) => {
      const rgb = pixelAt(data, width, x, y);
      const lum = luminance(rgb);
      if (lum > 52 && lum < 236 && rgb.r >= rgb.b - 12 && rgb.r >= rgb.g - 15) {
        const rednessBoost = Math.max(0, rgb.r - rgb.g - skinRG);
        const sat = saturation(rgb);
        const dist = colorDistanceRgb(rgb, skinRgb);
        const w = 0.25 + rednessBoost * 0.18 + dist * 0.04 + sat * 1.8;
        cr += rgb.r * w;
        cg += rgb.g * w;
        cb += rgb.b * w;
        cWeight += w;
      }
    });
  }
  const cheekPigment: RGB =
    cWeight > 0
      ? { r: clampByte(cr / cWeight), g: clampByte(cg / cWeight), b: clampByte(cb / cWeight) }
      : skinRgb;
  const cheekRedDelta = Math.max(0, cheekPigment.r - cheekPigment.g - skinRG);
  const cheekColorDelta = colorDistanceRgb(cheekPigment, skinRgb);

  // 4. Contour / Sculpt analysis (outer cheek hollows & jawline, excluding rosy blush)
  const contourBoxes = [
    subBox(face, 0.04, 0.21, 0.52, 0.78),
    subBox(face, 0.79, 0.96, 0.52, 0.78),
  ];
  const contourSamples: RGB[] = [];
  for (const box of contourBoxes) {
    forEachPixelInBox(width, height, box, (x, y) => {
      const rgb = pixelAt(data, width, x, y);
      const lum = luminance(rgb);
      const pixelRG = rgb.r - rgb.g;
      const isRosyBlush = pixelRG > skinRG + 12 && rgb.b > rgb.g * 0.95;
      if (lum > 38 && lum < skinLum - 12 && rgb.r >= rgb.b - 12 && !isRosyBlush) {
        contourSamples.push(rgb);
      }
    });
  }
  const contourRgb = meanRgb(contourSamples, {
    r: clampByte(skinRgb.r * 0.72),
    g: clampByte(skinRgb.g * 0.68),
    b: clampByte(skinRgb.b * 0.66),
  });
  const contourDepthDrop = skinLum - luminance(contourRgb);

  // 5. Highlighter / Glow analysis (nose bridge & upper cheekbones)
  const glowBoxes = [
    subBox(face, 0.42, 0.58, 0.36, 0.58),
    subBox(face, 0.22, 0.36, 0.39, 0.49),
    subBox(face, 0.64, 0.78, 0.39, 0.49),
  ];
  let glowTotal = 0;
  let glowSpecCount = 0;
  const glowSamples: RGB[] = [];
  for (const box of glowBoxes) {
    forEachPixelInBox(width, height, box, (x, y) => {
      const rgb = pixelAt(data, width, x, y);
      const lum = luminance(rgb);
      const sat = saturation(rgb);
      glowTotal++;
      if (lum > Math.min(238, skinLum + 32) && sat < 0.36) {
        glowSpecCount++;
        glowSamples.push(rgb);
      }
    });
  }
  const glowSpecRatio = glowTotal > 0 ? glowSpecCount / glowTotal : 0;
  const glowRgb = meanRgb(glowSamples, mixRgb(skinRgb, { r: 245, g: 230, b: 214 }, 0.5));

  // 6. Lip analysis (lower-center face, weighted away from skin)
  const lipBox = subBox(face, 0.28, 0.72, 0.66, 0.91);
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let lWeight = 0;
  let lipTotal = 0;
  let lipSpecCount = 0;

  forEachPixelInBox(width, height, lipBox, (x, y) => {
    const rgb = pixelAt(data, width, x, y);
    const lum = luminance(rgb);
    const sat = saturation(rgb);
    lipTotal++;
    const isGlossGlare = lum > Math.min(238, skinLum + 36) && sat < 0.42;
    if (isGlossGlare) {
      lipSpecCount++;
    }
    if (lum >= 26 && !isGlossGlare && !(lum > 240 && sat < 0.08)) {
      const dist = colorDistanceRgb(rgb, skinRgb);
      const rednessBoost = Math.max(0, rgb.r - rgb.g - skinRG);
      const w = 0.15 + dist * 0.06 + rednessBoost * 0.22 + sat * 2.5;
      lr += rgb.r * w;
      lg += rgb.g * w;
      lb += rgb.b * w;
      lWeight += w;
    }
  });
  const lipPigment: RGB =
    lWeight > 0
      ? { r: clampByte(lr / lWeight), g: clampByte(lg / lWeight), b: clampByte(lb / lWeight) }
      : skinRgb;
  const lipDelta = colorDistanceRgb(lipPigment, skinRgb);
  const lipSpecRatio = lipTotal > 0 ? lipSpecCount / lipTotal : 0;

  return buildLookFromMetrics(imageUri, {
    skinRgb,
    skinLum,
    baseSpecRatio,
    baseVariance,
    eyePigment,
    eyeDelta,
    eyeDarkRatio,
    eyeStrongBlackRatio,
    eyeShimmerRatio,
    cheekPigment,
    cheekRedDelta,
    cheekColorDelta,
    contourRgb,
    contourCount: contourSamples.length,
    contourDepthDrop,
    glowRgb,
    glowSpecRatio,
    lipPigment,
    lipDelta,
    lipSpecRatio,
  });
}

export async function analyzeLookFromUri(uri: string): Promise<LookAnalysisResult> {
  const decoded = await decodeResizedImage(uri);
  if (!decoded) {
    throw new Error('Could not decode selected makeup photo.');
  }
  return analyzeLookFromDecoded(decoded, uri);
}

export async function analyzeUndertoneFromUri(uri: string): Promise<UndertoneAnalysisResult> {
  const decoded = await decodeResizedImage(uri);
  if (!decoded) {
    return {
      ...buildSampleUndertoneAnalysis(),
      id: `tone_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      imageUri: uri,
      isSample: false,
    };
  }

  const { data, width, height } = decoded;
  const x0 = Math.floor(width * 0.22);
  const x1 = Math.floor(width * 0.78);
  const y0 = Math.floor(height * 0.18);
  const y1 = Math.floor(height * 0.78);

  let sr = 0;
  let sg = 0;
  let sb = 0;
  let skinCount = 0;
  const allLums: number[] = [];

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const idx = (y * width + x) * 4;
      const rgb = { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
      allLums.push(luminance(rgb));
      if (isSkinToneYCbCr(rgb)) {
        sr += rgb.r;
        sg += rgb.g;
        sb += rgb.b;
        skinCount++;
      }
    }
  }

  const skinRgb: RGB =
    skinCount > 12
      ? { r: clampByte(sr / skinCount), g: clampByte(sg / skinCount), b: clampByte(sb / skinCount) }
      : sampleRegion(data, width, height, 0.3, 0.7, 0.3, 0.65).avg;

  allLums.sort((a, b) => a - b);
  const p10 = allLums[Math.floor(allLums.length * 0.1)] ?? 50;
  const p90 = allLums[Math.floor(allLums.length * 0.9)] ?? 180;
  const contrastScore = Math.max(0, Math.min(100, Math.round(((p90 - p10) / 255) * 100)));
  const contrast: ContrastLevel = contrastScore >= 58 ? 'high' : contrastScore >= 34 ? 'medium' : 'low';

  const { undertone, warmthScore } = classifyWarmth(skinRgb);
  const palette = buildPaletteForUndertone(undertone, contrast);

  return {
    id: `tone_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: 'undertone',
    createdAt: new Date().toISOString(),
    imageUri: uri,
    undertone,
    contrast,
    skinSwatchHex: rgbToHex(skinRgb),
    warmthScore,
    contrastScore,
    ...palette,
  };
}

export async function analyzeProductPhotoFromUri(uri: string): Promise<{
  colorHex: string;
  category: MakeupCategory;
  finish: MakeupFinish;
}> {
  const decoded = await decodeResizedImage(uri);
  if (!decoded) {
    return { colorHex: '#B66F74', category: 'lip', finish: 'satin' };
  }
  const sample = sampleRegion(decoded.data, decoded.width, decoded.height, 0.25, 0.75, 0.25, 0.75, true);
  const rgb = sample.vibrant;
  const sat = saturation(rgb);
  const lum = luminance(rgb);

  let category: MakeupCategory = 'other';
  if (rgb.r > rgb.g + 42 && rgb.r > rgb.b + 28 && sat > 0.35) {
    category = lum < 130 ? 'lip' : 'blush';
  } else if (lum > 175 && sat < 0.35) {
    category = 'base';
  } else if (lum < 65) {
    category = 'eye_liner_mascara';
  } else if (rgb.r > rgb.b + 20 && lum >= 95 && lum <= 165) {
    category = 'highlighter_bronzer';
  } else {
    category = 'eyeshadow';
  }

  const finish: MakeupFinish = sample.specularRatio > 0.14 ? 'glossy' : sample.specularRatio > 0.06 ? 'satin' : 'matte';
  return { colorHex: rgbToHex(rgb), category, finish };
}

export function buildSampleLookAnalysis(): LookAnalysisResult {
  return {
    id: `sample_look_${Date.now()}`,
    type: 'look',
    createdAt: new Date().toISOString(),
    isSample: true,
    lookStyleKey: 'velvet_burgundy',
    overallFinish: 'velvet',
    undertoneHint: 'cool',
    paletteHexes: ['#7E2A3F', '#B66B7A', '#6A4754', '#DFB8A4', '#EACBB6'],
    steps: [
      makeStep('sample-base', 'base', 'velvet', '#DFB8A4', 'shade_base_velvet', 'tip_base_velvet'),
      makeStep('sample-blush', 'blush', 'satin', '#B66B7A', 'shade_blush_rosewood', 'tip_blush_high'),
      makeStep('sample-eye', 'eyeshadow', 'velvet', '#6A4754', 'shade_eye_plum', 'tip_eye_smoke'),
      makeStep('sample-liner', 'eye_liner_mascara', 'matte', '#2B1B1E', 'shade_liner_obsidian', 'tip_liner_tightline'),
      makeStep('sample-lip', 'lip', 'velvet', '#7E2A3F', 'shade_lip_velvet_berry', 'tip_lip_blur'),
      makeStep('sample-glow', 'highlighter_bronzer', 'shimmer', '#EACBB6', 'shade_glow_champagne', 'tip_glow_points'),
    ],
  };
}

export function buildSampleUndertoneAnalysis(): UndertoneAnalysisResult {
  return {
    id: `sample_tone_${Date.now()}`,
    type: 'undertone',
    createdAt: new Date().toISOString(),
    isSample: true,
    undertone: 'neutral',
    contrast: 'medium',
    skinSwatchHex: '#D7AE97',
    warmthScore: 26,
    contrastScore: 46,
    ...buildPaletteForUndertone('neutral', 'medium'),
  };
}

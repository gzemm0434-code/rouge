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
  try {
    const resized = await manipulateAsync(
      uri,
      [{ resize: { width: 96 } }],
      { compress: 0.78, format: SaveFormat.JPEG, base64: true }
    );
    if (!resized.base64) return null;
    const raw = base64ToUint8Array(resized.base64);
    return jpeg.decode(raw, { useTArray: true, formatAsRGBA: true, tolerantDecoding: true });
  } catch {
    return null;
  }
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

function buildLookFromMetrics(
  imageUri: string | undefined,
  eyeRgb: RGB,
  cheekRgb: RGB,
  lipRgb: RGB,
  skinRgb: RGB,
  specularRatio: number,
  variance: number
): LookAnalysisResult {
  const { undertone } = classifyWarmth(skinRgb);
  const lipLum = luminance(lipRgb);
  const cheekWarmth = cheekRgb.r - cheekRgb.b;
  const eyeLum = luminance(eyeRgb);

  const overallFinish: MakeupFinish =
    specularRatio > 0.16
      ? 'dewy'
      : specularRatio > 0.08
      ? 'satin'
      : variance < 24
      ? 'matte'
      : 'velvet';

  let lookStyleKey: LookStyleKey = 'velvet_burgundy';
  if (lipLum < 88 && cheekWarmth < 42) lookStyleKey = 'velvet_burgundy';
  else if (lipLum < 105 && eyeLum < 95) lookStyleKey = 'berry_espresso';
  else if (undertone === 'warm' && cheekWarmth > 48) lookStyleKey = 'sunkissed_bronze';
  else if (specularRatio > 0.14 && lipLum >= 120) lookStyleKey = 'champagne_editorial';
  else if (undertone === 'cool' || lipRgb.b > lipRgb.g + 12) lookStyleKey = 'soft_rose_glow';
  else lookStyleKey = 'mocha_satin';

  const baseHex = rgbToHex(mixRgb(skinRgb, { r: 222, g: 186, b: 162 }, 0.35));
  const blushHex = rgbToHex(mixRgb(cheekRgb, { r: 192, g: 108, b: 112 }, 0.35));
  const eyeHex = rgbToHex(mixRgb(eyeRgb, { r: 112, g: 76, b: 78 }, 0.35));
  const lipHex = rgbToHex(mixRgb(lipRgb, { r: 128, g: 42, b: 58 }, 0.35));
  const glowHex = overallFinish === 'dewy' ? '#EBCBB4' : '#DEC0AC';
  const linerHex = eyeLum < 105 ? '#26181A' : '#3C2621';

  const blushShade: ShadeKey =
    undertone === 'warm'
      ? 'shade_blush_peach'
      : undertone === 'cool'
      ? 'shade_blush_berry'
      : 'shade_blush_rosewood';

  const eyeShade: ShadeKey =
    lookStyleKey === 'sunkissed_bronze'
      ? 'shade_eye_bronze'
      : lookStyleKey === 'velvet_burgundy' || lookStyleKey === 'berry_espresso'
      ? 'shade_eye_plum'
      : lookStyleKey === 'champagne_editorial'
      ? 'shade_eye_champagne'
      : 'shade_eye_taupe';

  const lipShade: ShadeKey =
    lookStyleKey === 'velvet_burgundy'
      ? 'shade_lip_velvet_berry'
      : lookStyleKey === 'berry_espresso'
      ? 'shade_lip_fig'
      : lookStyleKey === 'sunkissed_bronze'
      ? 'shade_lip_terracotta'
      : lookStyleKey === 'champagne_editorial'
      ? 'shade_lip_honey_nude'
      : lookStyleKey === 'soft_rose_glow'
      ? 'shade_lip_rose_nude'
      : 'shade_lip_cinnamon';

  const steps: LookStep[] = [
    makeStep(
      'step-base',
      'base',
      overallFinish === 'dewy' ? 'dewy' : 'velvet',
      baseHex,
      overallFinish === 'dewy' ? 'shade_base_luminous' : 'shade_base_velvet',
      overallFinish === 'dewy' ? 'tip_base_dewy' : 'tip_base_velvet'
    ),
    makeStep(
      'step-blush',
      'blush',
      overallFinish === 'matte' ? 'matte' : 'satin',
      blushHex,
      blushShade,
      lookStyleKey === 'soft_rose_glow' ? 'tip_blush_drape' : 'tip_blush_high'
    ),
    makeStep(
      'step-eye',
      'eyeshadow',
      eyeLum > 125 ? 'shimmer' : 'velvet',
      eyeHex,
      eyeShade,
      eyeLum < 105 ? 'tip_eye_smoke' : 'tip_eye_soft'
    ),
    makeStep(
      'step-liner',
      'eye_liner_mascara',
      'matte',
      linerHex,
      eyeLum < 105 ? 'shade_liner_obsidian' : 'shade_liner_espresso',
      'tip_liner_tightline'
    ),
    makeStep(
      'step-lip',
      'lip',
      specularRatio > 0.14 ? 'glossy' : overallFinish === 'matte' ? 'matte' : 'velvet',
      lipHex,
      lipShade,
      specularRatio > 0.14 ? 'tip_lip_gloss' : 'tip_lip_blur'
    ),
    makeStep(
      'step-glow',
      'highlighter_bronzer',
      'shimmer',
      glowHex,
      undertone === 'cool' ? 'shade_glow_pearl' : undertone === 'warm' ? 'shade_glow_gold' : 'shade_glow_champagne',
      'tip_glow_points'
    ),
  ];

  return {
    id: `look_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: 'look',
    createdAt: new Date().toISOString(),
    imageUri,
    lookStyleKey,
    overallFinish,
    undertoneHint: undertone,
    paletteHexes: [lipHex, blushHex, eyeHex, baseHex, glowHex],
    steps,
  };
}

export async function analyzeLookFromUri(uri: string): Promise<LookAnalysisResult> {
  const decoded = await decodeResizedImage(uri);
  if (!decoded) {
    return {
      ...buildSampleLookAnalysis(),
      id: `look_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      imageUri: uri,
      isSample: false,
    };
  }

  const eyeSample = sampleRegion(decoded.data, decoded.width, decoded.height, 0.25, 0.75, 0.22, 0.42, true);
  const cheekSample = sampleRegion(decoded.data, decoded.width, decoded.height, 0.18, 0.82, 0.42, 0.62, true);
  const lipSample = sampleRegion(decoded.data, decoded.width, decoded.height, 0.30, 0.70, 0.64, 0.84, true);
  const centerSample = sampleRegion(decoded.data, decoded.width, decoded.height, 0.25, 0.75, 0.28, 0.72, false);

  return buildLookFromMetrics(
    uri,
    eyeSample.vibrant,
    cheekSample.vibrant,
    lipSample.vibrant,
    centerSample.avg,
    Math.max(lipSample.specularRatio, centerSample.specularRatio),
    centerSample.variance
  );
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

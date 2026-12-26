import type {
  BagItem,
  LookStep,
  MakeupCategory,
  MakeupFinish,
  UndertoneType,
} from '../types/rouge';
import { hexToRgb } from './colorAnalysis';

const CATEGORY_KEYWORDS: Array<{ category: MakeupCategory; words: string[]; defaultHex: string }> = [
  {
    category: 'blush',
    words: [
      'allık', 'allik', 'blush', 'rouge', 'rubor', 'cheek', 'チーク', '블러셔',
      'orgasm', 'soft pinch', 'rosy glow', 'cheek pop', 'baked blush', 'double-take blush',
      'buttermelt blush', 'little round pot', 'facefinity blush', 'camo liquid blush',
      'color icon blush', 'maxi blush', 'lumi le liquid blush',
    ],
    defaultHex: '#C97B80',
  },
  {
    category: 'lip',
    words: [
      'ruj', 'lipstick', 'lip', 'lip gloss', 'lip liner', 'lipliner', 'dudak', 'dudak kalemi',
      'gloss', 'lip tint', 'tint', 'lippenstift', 'lèvres', 'labial', 'rossetto', 'batom',
      'リップ', '립', '틴트', 'velvet teddy', 'pillow talk', 'ruby woo', 'black honey',
      'almost lipstick', 'matte ink', 'lip cream', 'butter gloss', 'gloss bomb', 'chachatint',
      'color sensational', 'super lustrous', 'powermatte', 'rouge dior', 'volupté shine',
      'rum raisin', 'black cherry', 'cream lip stain', 'unlimited double touch',
      'lifter gloss', 'stay glossy', 'lasting finish', 'colour elixir',
    ],
    defaultHex: '#8E3348',
  },
  {
    category: 'eye_liner_mascara',
    words: [
      'maskara', 'mascara', 'rimel', 'eyeliner', 'göz kalemi', 'goz kalemi', 'kajal',
      'liner', 'lash', 'sky high', 'telescopic', 'マスカラ', '마스카라', 'delineador', 'máscara',
      'epic ink', 'eyepencil', 'smart colour eyepencil', 'lash paradise', 'scandaleyes',
    ],
    defaultHex: '#2C1E1B',
  },
  {
    category: 'eyeshadow',
    words: [
      'eye contouring', "magnif'eyes", 'eyeshadow multi-stick',
    ],
    defaultHex: '#7A5458',
  },
  {
    category: 'highlighter_bronzer',
    words: [
      'highlighter', 'aydınlatıcı', 'aydinlatici', 'bronzer', 'kontür', 'kontur', 'contour',
      'contouring', 'illuminante', 'iluminador', 'bronzing', 'ハイライト', '하이라이터', '브론저', 'hoola',
      'flawless filter', 'liquid luminizer', 'mineralize skinfinish', 'butter bronzer',
      'match stix', 'sculpting powder', 'artclass', 'rodin shading', 'contour wand',
      'wonder stick', 'sculpt stick', 'シェーディング', '쉐딩', '컨투어',
      'glow fusion', 'more than glow', 'beam bright', 'megaglo', 'melted sun',
      'sculpting touch', 'fresh wear bronzer', 'natural bronzer', 'poudre de soleil',
      'buttermelt highlighter', 'highlight beauty wand',
    ],
    defaultHex: '#D8B28E',
  },
  {
    category: 'eyeshadow',
    words: [
      'far', 'eyeshadow', 'shadow', 'palet', 'palette', 'lidschatten', 'ombretto',
      'sombra', 'oogschaduw', 'アイシャドウ', '섀도우', 'fard',
      'eyes to mesmerise', 'moondust', 'shadow stick', 'color tattoo', 'naked heat',
      'water eyeshadow', 'satin edition', 'colorstay creme', 'reloaded eyeshadow',
      'bite size', 'jumbo eye pencil', "magnif'eyes", 'eyeshadow multi-stick',
    ],
    defaultHex: '#7A5458',
  },
  {
    category: 'base',
    words: [
      'fondöten', 'fondoten', 'foundation', 'fit me', 'concealer', 'kapatıcı', 'kapatici',
      'bb', 'cc', 'primer', 'pudra', 'powder', 'serum tint', 'skin tint', 'teint',
      'fondotinta', 'ファンデ', '파운데이션', '쿠션', 'base', 'cushion',
      'luminous silk', 'double wear', 'tinted serum', 'healthy mix', 'halo glow liquid filter',
      'lumi-matte', 'fresh wear foundation', 'hd liquid coverage', 'photo focus',
    ],
    defaultHex: '#DBB49B',
  },
];

const COLOR_HINTS: Array<{ words: string[]; hex: string }> = [
  { words: ['şeftali', 'seftali', 'peach', 'pfirsich', 'pêche', 'durazno', 'pesca', 'perzik', 'persiko', 'ピーチ', '피치'], hex: '#DE9078' },
  { words: ['kahverengi', 'kahve', 'brown', 'espresso', 'braun', 'brun', 'marrón', 'marrone', 'bruin', 'ブラウン', '브라운', 'chocolate', 'cocoa'], hex: '#4B3027' },
  { words: ['siyah', 'black', 'noir', 'schwarz', 'negro', 'nero', 'zwart', 'ブラック', '블랙', 'obsidian'], hex: '#231A1D' },
  { words: ['bordo', 'burgundy', 'berry', 'böğürtlen', 'erik', 'plum', 'wine', 'şarap', 'fig', 'incir', 'バーガンディ', '버건디'], hex: '#7A273E' },
  { words: ['pembe', 'rose', 'gül', 'gul', 'pink', 'mauve', 'leylak', 'rosa', 'ピンク', '핑크', '로즈'], hex: '#C67B8C' },
  { words: ['kırmızı', 'kirmizi', 'red', 'kiraz', 'cherry', 'rot', 'rosso', 'vermelho', 'レッド', '레드'], hex: '#A92E3B' },
  { words: ['nude', 'bej', 'beige', 'tarçın', 'cinnamon', 'bal', 'honey', 'ヌード', '누드'], hex: '#B98170' },
  { words: ['mercan', 'coral', 'turuncu', 'terracotta', 'corail', 'コーラル', '코랄'], hex: '#C96656' },
  { words: ['şampanya', 'gold', 'altın', 'champagne', 'bronze', 'bronz', 'ゴールド', '골드'], hex: '#D6AE88' },
];

const FINISH_HINTS: Array<{ words: string[]; finish: MakeupFinish }> = [
  { words: ['mat', 'matte', 'opaco', 'マット', '매트'], finish: 'matte' },
  { words: ['gloss', 'parlak', 'vinyl', 'shiny', 'グロス', '글로스', '틴트'], finish: 'glossy' },
  { words: ['kadife', 'velvet', 'samt', 'velours', 'ベルベット', '벨벳'], finish: 'velvet' },
  { words: ['ıslak', 'dewy', 'glow', 'ışıltı', 'ツヤ', '글로우'], finish: 'dewy' },
  { words: ['sedef', 'shimmer', 'metal', 'sparkle', 'シマー', '쉬머'], finish: 'shimmer' },
  { words: ['saten', 'satin', 'satijn', 'サテン', '새틴'], finish: 'satin' },
];

const NON_LATIN_RE = /[^\u0000-\u024F\s]/;
const LATIN_BOUNDARY_CLASS = 'a-zA-Z0-9çğıöşüÇĞİÖŞÜäöüßéèêàâîïôûùñáíóú';

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(lowerText: string, word: string): boolean {
  const lowerWord = word.toLocaleLowerCase();
  if (NON_LATIN_RE.test(lowerWord) || lowerWord.includes(' ') || lowerWord.length >= 6) {
    return lowerText.includes(lowerWord);
  }
  const pattern = new RegExp(
    `(?:^|[^${LATIN_BOUNDARY_CLASS}])${escapeRegExp(lowerWord)}(?:$|[^${LATIN_BOUNDARY_CLASS}])`
  );
  return pattern.test(lowerText);
}

export function inferCategoryFromName(name: string): { category: MakeupCategory; defaultHex: string } {
  const lower = name.toLocaleLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.words.some((w) => matchesKeyword(lower, w))) {
      return { category: entry.category, defaultHex: entry.defaultHex };
    }
  }
  return { category: 'other', defaultHex: '#B67B82' };
}

export function inferColorHexFromName(name: string, fallbackHex: string): string {
  const lower = name.toLocaleLowerCase();
  for (const hint of COLOR_HINTS) {
    if (hint.words.some((w) => matchesKeyword(lower, w))) {
      return hint.hex;
    }
  }
  return fallbackHex;
}

export function inferFinishFromName(name: string, category: MakeupCategory): MakeupFinish {
  const lower = name.toLocaleLowerCase();
  for (const hint of FINISH_HINTS) {
    if (hint.words.some((w) => matchesKeyword(lower, w))) {
      return hint.finish;
    }
  }
  if (category === 'eye_liner_mascara') return 'matte';
  if (category === 'highlighter_bronzer') return 'shimmer';
  if (category === 'base') return 'satin';
  return 'satin';
}

export function parseCommaSeparatedProducts(raw: string): BagItem[] {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const seen = new Set<string>();
  const now = Date.now();
  const items: BagItem[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const name = tokens[i];
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const { category, defaultHex } = inferCategoryFromName(name);
    const colorHex = inferColorHexFromName(name, defaultHex);
    const finish = inferFinishFromName(name, category);

    items.push({
      id: `bag_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      category,
      finish,
      colorHex,
      createdAt: new Date(now + i).toISOString(),
    });
  }

  return items;
}

function colorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function matchLookStepWithBag(step: LookStep, bagItems: BagItem[]): BagItem | null {
  const sameCategory = bagItems.filter((item) => item.category === step.category);
  if (sameCategory.length === 0) return null;

  // For base & liner/mascara, any item in the category counts as a functional match.
  if (step.category === 'base' || step.category === 'eye_liner_mascara') {
    return sameCategory[0];
  }

  let best: BagItem | null = null;
  let bestDist = Infinity;
  for (const item of sameCategory) {
    const dist = colorDistance(step.colorHex, item.colorHex);
    if (dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }

  // Return null when shades are too far apart so missing shades stay flagged.
  return best && bestDist <= 145 ? best : null;
}

export function computeBagHarmony(undertone: UndertoneType, bagItems: BagItem[]): { matched: number; total: number } {
  const total = bagItems.length;
  if (total === 0) return { matched: 0, total: 0 };

  let matched = 0;
  for (const item of bagItems) {
    if (item.category === 'base' || item.category === 'eye_liner_mascara' || item.category === 'other') {
      matched++;
      continue;
    }
    const { r, g, b } = hexToRgb(item.colorHex);
    const rb = r - b;
    if (undertone === 'neutral') {
      matched++;
    } else if (undertone === 'warm' && rb >= 22) {
      matched++;
    } else if (undertone === 'cool' && rb <= 56) {
      matched++;
    } else if (undertone === 'olive' && Math.abs(g - r * 0.55) < 62) {
      matched++;
    }
  }
  return { matched, total };
}

export type MakeupCategory =
  | 'base'
  | 'blush'
  | 'eyeshadow'
  | 'eye_liner_mascara'
  | 'lip'
  | 'highlighter_bronzer'
  | 'other';

export type MakeupFinish =
  | 'matte'
  | 'satin'
  | 'dewy'
  | 'shimmer'
  | 'velvet'
  | 'glossy';

export type UndertoneType = 'warm' | 'cool' | 'neutral' | 'olive';

export type ContrastLevel = 'low' | 'medium' | 'high';

export type ColorSeasonKey =
  | 'warm_autumn'
  | 'warm_spring'
  | 'cool_winter'
  | 'cool_summer'
  | 'neutral_soft'
  | 'neutral_bright'
  | 'olive_deep'
  | 'olive_soft';

export type LookStyleKey =
  | 'velvet_burgundy'
  | 'soft_rose_glow'
  | 'sunkissed_bronze'
  | 'berry_espresso'
  | 'champagne_editorial'
  | 'mocha_satin';

export type ShadeKey =
  | 'shade_base_luminous'
  | 'shade_base_velvet'
  | 'shade_blush_rosewood'
  | 'shade_blush_peach'
  | 'shade_blush_berry'
  | 'shade_blush_terracotta'
  | 'shade_blush_mauve'
  | 'shade_eye_champagne'
  | 'shade_eye_taupe'
  | 'shade_eye_plum'
  | 'shade_eye_bronze'
  | 'shade_eye_cocoa'
  | 'shade_eye_slate'
  | 'shade_liner_espresso'
  | 'shade_liner_obsidian'
  | 'shade_lip_velvet_berry'
  | 'shade_lip_cinnamon'
  | 'shade_lip_rose_nude'
  | 'shade_lip_cherry'
  | 'shade_lip_fig'
  | 'shade_lip_terracotta'
  | 'shade_lip_mauve_silk'
  | 'shade_lip_coral_tint'
  | 'shade_lip_garnet'
  | 'shade_lip_honey_nude'
  | 'shade_glow_champagne'
  | 'shade_glow_pearl'
  | 'shade_glow_gold'
  | 'shade_contour_cool_ash'
  | 'shade_contour_soft_taupe'
  | 'shade_contour_warm_sculpt'
  | 'shade_contour_deep_sculpt';

export type TipKey =
  | 'tip_base_dewy'
  | 'tip_base_velvet'
  | 'tip_blush_high'
  | 'tip_blush_drape'
  | 'tip_eye_soft'
  | 'tip_eye_smoke'
  | 'tip_liner_tightline'
  | 'tip_lip_blur'
  | 'tip_lip_gloss'
  | 'tip_glow_points'
  | 'tip_swatch_lip'
  | 'tip_swatch_blush'
  | 'tip_swatch_eye'
  | 'tip_swatch_contour';

export type MetalKey = 'gold' | 'rose_gold' | 'silver' | 'white_gold' | 'champagne_gold' | 'antique_bronze';

export type AvoidKey =
  | 'avoid_warm_1'
  | 'avoid_warm_2'
  | 'avoid_cool_1'
  | 'avoid_cool_2'
  | 'avoid_neutral_1'
  | 'avoid_neutral_2'
  | 'avoid_olive_1'
  | 'avoid_olive_2';

export interface BagItem {
  id: string;
  name: string;
  category: MakeupCategory;
  finish: MakeupFinish;
  colorHex: string;
  photoUri?: string;
  createdAt: string;
}

export interface LookStep {
  id: string;
  category: MakeupCategory;
  finish: MakeupFinish;
  colorHex: string;
  shadeKey: ShadeKey;
  tipKey: TipKey;
}

export interface LookAnalysisResult {
  id: string;
  type: 'look';
  createdAt: string;
  imageUri?: string;
  isSample?: boolean;
  lookStyleKey: LookStyleKey;
  overallFinish: MakeupFinish;
  undertoneHint: UndertoneType;
  paletteHexes: string[];
  steps: LookStep[];
}

export interface PaletteSwatch {
  id: string;
  category: MakeupCategory;
  finish: MakeupFinish;
  colorHex: string;
  shadeKey: ShadeKey;
  tipKey: TipKey;
}

export interface UndertoneAnalysisResult {
  id: string;
  type: 'undertone';
  createdAt: string;
  imageUri?: string;
  isSample?: boolean;
  undertone: UndertoneType;
  contrast: ContrastLevel;
  seasonKey: ColorSeasonKey;
  skinSwatchHex: string;
  warmthScore: number;
  contrastScore: number;
  bestMetals: MetalKey[];
  avoidKeys: AvoidKey[];
  lipPalette: PaletteSwatch[];
  blushPalette: PaletteSwatch[];
  eyeshadowPalette: PaletteSwatch[];
  contourPalette: PaletteSwatch[];
}

export type SavedEntry = LookAnalysisResult | UndertoneAnalysisResult;

export interface AppPreferences {
  hapticsEnabled: boolean;
  autoBagMatch: boolean;
}

export type MainTab = 'analyze' | 'bag' | 'saved';
export type AnalyzeMode = 'look' | 'undertone';
export type ActiveRoute =
  | { name: 'tabs' }
  | { name: 'settings' }
  | { name: 'look_result'; result: LookAnalysisResult; returnTo: MainTab | 'settings' }
  | { name: 'undertone_result'; result: UndertoneAnalysisResult; returnTo: MainTab | 'settings' };

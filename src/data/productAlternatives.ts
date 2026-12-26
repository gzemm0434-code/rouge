import type { ShadeKey } from '../types/rouge';

export interface ProductAlternative {
  brand: string;
  productName: string;
  shade: string;
  tierHint: 'everyday' | 'luxe';
}

/**
 * Curated nominative text references for cosmetic alternatives offering a similar
 * visual effect, color family, and finish. No logos, brand imagery, or endorsements
 * are included; shown purely for informational purposes.
 */
export const PRODUCT_ALTERNATIVES: Record<ShadeKey, [ProductAlternative, ProductAlternative]> = {
  // Base / Foundation
  shade_base_luminous: [
    {
      brand: "L'Oréal Paris",
      productName: 'True Match Nude Plumping Tinted Serum',
      shade: '2–3 Light',
      tierHint: 'everyday',
    },
    {
      brand: 'Armani Beauty',
      productName: 'Luminous Silk Foundation',
      shade: '4.5 Neutral',
      tierHint: 'luxe',
    },
  ],
  shade_base_velvet: [
    {
      brand: 'Maybelline New York',
      productName: 'Fit Me Matte + Poreless Foundation',
      shade: '110 Porcelain',
      tierHint: 'everyday',
    },
    {
      brand: 'Estée Lauder',
      productName: 'Double Wear Stay-in-Place Foundation',
      shade: '2N1 Desert Beige',
      tierHint: 'luxe',
    },
  ],

  // Blush
  shade_blush_rosewood: [
    {
      brand: 'Rare Beauty',
      productName: 'Soft Pinch Liquid Blush',
      shade: 'Hope',
      tierHint: 'luxe',
    },
    {
      brand: 'NARS',
      productName: 'Blush',
      shade: 'Behave',
      tierHint: 'luxe',
    },
  ],
  shade_blush_peach: [
    {
      brand: 'Milani',
      productName: 'Baked Blush',
      shade: '05 Luminoso',
      tierHint: 'everyday',
    },
    {
      brand: 'NARS',
      productName: 'Blush',
      shade: 'Orgasm',
      tierHint: 'luxe',
    },
  ],
  shade_blush_berry: [
    {
      brand: 'Rare Beauty',
      productName: 'Soft Pinch Liquid Blush',
      shade: 'Believe',
      tierHint: 'luxe',
    },
    {
      brand: 'Clinique',
      productName: 'Cheek Pop Blush',
      shade: '15 Pansy Pop',
      tierHint: 'luxe',
    },
  ],
  shade_blush_terracotta: [
    {
      brand: 'Rare Beauty',
      productName: 'Soft Pinch Liquid Blush',
      shade: 'Love',
      tierHint: 'luxe',
    },
    {
      brand: 'Patrick Ta',
      productName: 'Major Headlines Double-Take Blush',
      shade: "She's So LA",
      tierHint: 'luxe',
    },
  ],
  shade_blush_mauve: [
    {
      brand: 'Rare Beauty',
      productName: 'Soft Pinch Liquid Blush',
      shade: 'Encourage',
      tierHint: 'luxe',
    },
    {
      brand: 'Dior',
      productName: 'Backstage Rosy Glow Blush',
      shade: '001 Pink',
      tierHint: 'luxe',
    },
  ],

  // Eyeshadow
  shade_eye_champagne: [
    {
      brand: 'Charlotte Tilbury',
      productName: 'Eyes to Mesmerise',
      shade: 'Champagne',
      tierHint: 'luxe',
    },
    {
      brand: 'Urban Decay',
      productName: '24/7 Moondust Eyeshadow',
      shade: 'Space Cowboy',
      tierHint: 'luxe',
    },
  ],
  shade_eye_taupe: [
    {
      brand: 'MAC Cosmetics',
      productName: 'Eyeshadow',
      shade: 'Satin Taupe',
      tierHint: 'luxe',
    },
    {
      brand: 'Bobbi Brown',
      productName: 'Long-Wear Cream Shadow Stick',
      shade: 'Taupe',
      tierHint: 'luxe',
    },
  ],
  shade_eye_plum: [
    {
      brand: 'MAC Cosmetics',
      productName: 'Eyeshadow',
      shade: 'Sketch',
      tierHint: 'luxe',
    },
    {
      brand: 'Charlotte Tilbury',
      productName: 'Luxury Palette',
      shade: 'The Vintage Vamp',
      tierHint: 'luxe',
    },
  ],
  shade_eye_bronze: [
    {
      brand: 'Maybelline New York',
      productName: 'Color Tattoo 24H Eyeshadow',
      shade: '35 On and On Bronze',
      tierHint: 'everyday',
    },
    {
      brand: 'Urban Decay',
      productName: 'Naked Heat Eyeshadow Palette',
      shade: 'Scorched',
      tierHint: 'luxe',
    },
  ],
  shade_eye_cocoa: [
    {
      brand: 'Bobbi Brown',
      productName: 'Long-Wear Cream Shadow Stick',
      shade: 'Bark',
      tierHint: 'luxe',
    },
    {
      brand: 'MAC Cosmetics',
      productName: 'Eyeshadow',
      shade: 'Swiss Chocolate',
      tierHint: 'luxe',
    },
  ],
  shade_eye_slate: [
    {
      brand: 'MAC Cosmetics',
      productName: 'Eyeshadow',
      shade: 'Print',
      tierHint: 'luxe',
    },
    {
      brand: 'Urban Decay',
      productName: '24/7 Eyeshadow',
      shade: 'Mushroom',
      tierHint: 'luxe',
    },
  ],

  // Liner & Mascara
  shade_liner_obsidian: [
    {
      brand: "L'Oréal Paris",
      productName: 'Telescopic Mascara',
      shade: 'Carbon Black',
      tierHint: 'everyday',
    },
    {
      brand: 'Maybelline New York',
      productName: 'Lash Sensational Sky High Mascara',
      shade: 'Very Black',
      tierHint: 'everyday',
    },
  ],
  shade_liner_espresso: [
    {
      brand: "L'Oréal Paris",
      productName: 'Telescopic Lift Mascara',
      shade: 'Black Brown',
      tierHint: 'everyday',
    },
    {
      brand: 'Maybelline New York',
      productName: 'Lash Sensational Sky High Mascara',
      shade: 'True Brown',
      tierHint: 'everyday',
    },
  ],

  // Lips
  shade_lip_velvet_berry: [
    {
      brand: 'NYX Professional Makeup',
      productName: 'Soft Matte Lip Cream',
      shade: 'Copenhagen',
      tierHint: 'everyday',
    },
    {
      brand: 'MAC Cosmetics',
      productName: 'Matte Lipstick',
      shade: 'Diva',
      tierHint: 'luxe',
    },
  ],
  shade_lip_cinnamon: [
    {
      brand: 'Maybelline New York',
      productName: 'Color Sensational Lipstick',
      shade: '656 Clay Crush',
      tierHint: 'everyday',
    },
    {
      brand: 'MAC Cosmetics',
      productName: 'Matte Lipstick',
      shade: 'Velvet Teddy',
      tierHint: 'luxe',
    },
  ],
  shade_lip_rose_nude: [
    {
      brand: 'Maybelline New York',
      productName: 'SuperStay Matte Ink',
      shade: '65 Seductress',
      tierHint: 'everyday',
    },
    {
      brand: 'Charlotte Tilbury',
      productName: 'Matte Revolution Lipstick',
      shade: 'Pillow Talk',
      tierHint: 'luxe',
    },
  ],
  shade_lip_cherry: [
    {
      brand: 'MAC Cosmetics',
      productName: 'Retro Matte Lipstick',
      shade: 'Ruby Woo',
      tierHint: 'luxe',
    },
    {
      brand: 'Dior',
      productName: 'Rouge Dior Lipstick',
      shade: '999 Velvet',
      tierHint: 'luxe',
    },
  ],
  shade_lip_fig: [
    {
      brand: 'Revlon',
      productName: 'Super Lustrous Lipstick',
      shade: 'Rum Raisin',
      tierHint: 'everyday',
    },
    {
      brand: 'Clinique',
      productName: 'Almost Lipstick',
      shade: 'Black Honey',
      tierHint: 'luxe',
    },
  ],
  shade_lip_terracotta: [
    {
      brand: 'Maybelline New York',
      productName: 'Color Sensational Lipstick',
      shade: '660 Touch of Spice',
      tierHint: 'everyday',
    },
    {
      brand: 'MAC Cosmetics',
      productName: 'Matte Lipstick',
      shade: 'Chili',
      tierHint: 'luxe',
    },
  ],
  shade_lip_mauve_silk: [
    {
      brand: 'Maybelline New York',
      productName: 'SuperStay Matte Ink',
      shade: '15 Lover',
      tierHint: 'everyday',
    },
    {
      brand: 'MAC Cosmetics',
      productName: 'Satin Lipstick',
      shade: 'Twig',
      tierHint: 'luxe',
    },
  ],
  shade_lip_coral_tint: [
    {
      brand: 'Benefit Cosmetics',
      productName: 'ChaChaTint',
      shade: 'Mango Coral',
      tierHint: 'luxe',
    },
    {
      brand: 'YSL Beauty',
      productName: 'Rouge Volupté Shine',
      shade: '12 Corail Dolman',
      tierHint: 'luxe',
    },
  ],
  shade_lip_garnet: [
    {
      brand: 'Revlon',
      productName: 'Super Lustrous Lipstick',
      shade: '477 Black Cherry',
      tierHint: 'everyday',
    },
    {
      brand: 'NARS',
      productName: 'Powermatte Lip Pigment',
      shade: 'Under My Thumb',
      tierHint: 'luxe',
    },
  ],
  shade_lip_honey_nude: [
    {
      brand: 'NYX Professional Makeup',
      productName: 'Butter Gloss',
      shade: '14 Madeleine',
      tierHint: 'everyday',
    },
    {
      brand: 'Fenty Beauty',
      productName: 'Gloss Bomb Universal Lip Luminizer',
      shade: 'Fenty Glow',
      tierHint: 'luxe',
    },
  ],

  // Highlighter & Bronzer
  shade_glow_champagne: [
    {
      brand: 'Charlotte Tilbury',
      productName: 'Hollywood Flawless Filter',
      shade: '3 Fair',
      tierHint: 'luxe',
    },
    {
      brand: 'Rare Beauty',
      productName: 'Positive Light Liquid Luminizer',
      shade: 'Mesmerize',
      tierHint: 'luxe',
    },
  ],
  shade_glow_pearl: [
    {
      brand: 'Rare Beauty',
      productName: 'Positive Light Liquid Luminizer',
      shade: 'Enlighten',
      tierHint: 'luxe',
    },
    {
      brand: 'MAC Cosmetics',
      productName: 'Mineralize Skinfinish',
      shade: 'Lightscapade',
      tierHint: 'luxe',
    },
  ],
  shade_glow_gold: [
    {
      brand: 'Physicians Formula',
      productName: 'Murumuru Butter Bronzer',
      shade: 'Bronzer',
      tierHint: 'everyday',
    },
    {
      brand: 'Benefit Cosmetics',
      productName: 'Hoola Matte Bronzer',
      shade: 'Original',
      tierHint: 'luxe',
    },
  ],

  // Contour
  shade_contour_cool_ash: [
    {
      brand: 'Too Cool For School',
      productName: 'Artclass by Rodin Shading',
      shade: '01 Classic',
      tierHint: 'everyday',
    },
    {
      brand: 'Fenty Beauty',
      productName: 'Match Stix Matte Contour Skinstick',
      shade: 'Amber',
      tierHint: 'luxe',
    },
  ],
  shade_contour_soft_taupe: [
    {
      brand: 'e.l.f. Cosmetics',
      productName: 'Halo Glow Contour Beauty Wand',
      shade: 'Fair/Light',
      tierHint: 'everyday',
    },
    {
      brand: 'Kevyn Aucoin',
      productName: 'The Sculpting Powder',
      shade: 'Medium',
      tierHint: 'luxe',
    },
  ],
  shade_contour_warm_sculpt: [
    {
      brand: 'NYX Professional Makeup',
      productName: 'Wonder Stick Dual-Ended Cream Contour',
      shade: 'Medium',
      tierHint: 'everyday',
    },
    {
      brand: 'Charlotte Tilbury',
      productName: 'Hollywood Contour Wand',
      shade: 'Fair-Medium',
      tierHint: 'luxe',
    },
  ],
  shade_contour_deep_sculpt: [
    {
      brand: 'e.l.f. Cosmetics',
      productName: 'Halo Glow Contour Beauty Wand',
      shade: 'Deep/Rich',
      tierHint: 'everyday',
    },
    {
      brand: 'Fenty Beauty',
      productName: 'Match Stix Matte Contour Skinstick',
      shade: 'Espresso',
      tierHint: 'luxe',
    },
  ],
};

export function formatAlternativeLabel(alt: ProductAlternative): string {
  return `${alt.brand} ${alt.productName} — ${alt.shade}`;
}

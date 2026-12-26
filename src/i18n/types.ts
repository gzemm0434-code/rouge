export type LanguageCode =
  | 'tr'
  | 'en'
  | 'de'
  | 'fr'
  | 'es'
  | 'it'
  | 'nl'
  | 'sv'
  | 'nb'
  | 'da'
  | 'ja'
  | 'ko'
  | 'pt';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  regionLabel: string;
  flag: string;
  bcp47: string;
}

export interface TranslationDictionary {
  // Navigation & Tabs
  tab_analyze: string;
  tab_bag: string;
  tab_saved: string;
  a11y_settings: string;
  a11y_back: string;
  a11y_bookmark: string;
  a11y_edit: string;
  a11y_delete: string;
  a11y_close: string;

  // Common Actions
  common_cancel: string;
  common_confirm: string;
  common_save: string;
  common_saved: string;
  common_delete: string;
  common_edit: string;
  common_done: string;
  common_add_short: string;
  common_add_to_bag: string;
  common_preview_sample: string;
  common_try_gallery: string;
  common_open_settings: string;
  common_all: string;
  common_clear: string;
  common_search_language: string;
  common_no_results: string;

  // Analyze Screen (Look & Undertone)
  analyze_look_title: string;
  analyze_undertone_title: string;
  analyze_seg_look: string;
  analyze_seg_undertone: string;
  analyze_look_arch_title: string;
  analyze_look_arch_sub: string;
  analyze_undertone_arch_title: string;
  analyze_undertone_arch_sub: string;
  analyze_pick_gallery: string;
  analyze_take_photo: string;
  analyze_take_selfie: string;
  analyze_loading_look: string;
  analyze_loading_undertone: string;
  analyze_bag_empty_title: string;
  analyze_bag_empty_sub: string;
  analyze_bag_count_title: string;
  analyze_bag_count_sub: string;
  analyze_bag_manage: string;

  // Bag Screen
  bag_title: string;
  bag_subtitle: string;
  bag_scan_btn: string;
  bag_gallery_btn: string;
  bag_or_type: string;
  bag_input_placeholder: string;
  bag_add_btn: string;
  bag_saved_header: string;
  bag_empty_title: string;
  bag_empty_sub: string;
  bag_delete_title: string;
  bag_delete_body: string;
  bag_added_toast: string;
  bag_added_one_toast: string;
  bag_updated_toast: string;
  bag_deleted_toast: string;
  bag_input_empty_toast: string;
  bag_duplicate_toast: string;
  bag_scan_loading: string;
  bag_photo_badge: string;

  // Label Scan / Edit Product Modal
  modal_scan_title: string;
  modal_edit_title: string;
  modal_product_name_label: string;
  modal_product_name_placeholder: string;
  modal_category_label: string;
  modal_finish_label: string;
  modal_color_label: string;
  modal_save_product: string;

  // Saved Screen
  saved_title: string;
  saved_subtitle: string;
  saved_empty_title: string;
  saved_empty_sub: string;
  saved_filter_looks: string;
  saved_filter_palettes: string;
  saved_type_look: string;
  saved_type_palette: string;
  saved_delete_title: string;
  saved_delete_body: string;
  saved_removed_toast: string;
  saved_saved_toast: string;
  saved_steps_count: string;
  saved_missing_count: string;
  saved_all_owned: string;

  // Look Result Screen
  look_result_title: string;
  look_sample_badge: string;
  look_extracted_palette: string;
  look_overall_finish: string;
  look_undertone_hint: string;
  look_owned_label: string;
  look_missing_label: string;
  look_filter_missing: string;
  look_filter_owned: string;
  look_status_owned: string;
  look_status_missing: string;
  look_matched_with: string;
  look_recipe_steps: string;
  look_recipe_intro: string;
  look_howto_label: string;
  look_alternatives_heading: string;
  look_alt_brand_label: string;
  look_alt_shade_label: string;
  look_alt_more_label: string;
  brand_disclaimer: string;
  look_save_btn: string;
  look_unsave_btn: string;
  look_analyze_another: string;
  look_no_filter_items: string;

  // Undertone Result Screen
  undertone_result_title: string;
  undertone_label: string;
  contrast_label: string;
  season_label: string;
  best_metals_label: string;
  avoid_shades_label: string;
  bag_harmony_title: string;
  bag_harmony_sub: string;
  bag_harmony_empty: string;
  palette_lips: string;
  palette_blush: string;
  palette_eyeshadow: string;
  palette_contour: string;
  palette_tap_hint: string;
  palette_save_btn: string;
  palette_unsave_btn: string;

  // Settings Screen
  settings_title: string;
  settings_language_section: string;
  settings_language_label: string;
  settings_language_modal_title: string;
  settings_language_changed_toast: string;
  settings_prefs_section: string;
  settings_haptics_label: string;
  settings_haptics_sub: string;
  settings_automatch_label: string;
  settings_automatch_sub: string;
  settings_preview_section: string;
  settings_preview_look: string;
  settings_preview_look_sub: string;
  settings_preview_palette: string;
  settings_preview_palette_sub: string;
  settings_data_section: string;
  settings_clear_bag: string;
  settings_clear_bag_sub: string;
  settings_clear_bag_confirm_title: string;
  settings_clear_bag_confirm_body: string;
  settings_clear_saved: string;
  settings_clear_saved_sub: string;
  settings_clear_saved_confirm_title: string;
  settings_clear_saved_confirm_body: string;
  settings_cleared_toast: string;
  settings_about_section: string;
  settings_privacy_note: string;
  settings_version_label: string;

  // Permissions & Error Modals
  perm_gallery_title: string;
  perm_gallery_body: string;
  perm_camera_title: string;
  perm_camera_body: string;
  analysis_error_title: string;
  analysis_error_body: string;

  // Categories
  cat_base: string;
  cat_blush: string;
  cat_eyeshadow: string;
  cat_eye_liner_mascara: string;
  cat_lip: string;
  cat_highlighter_bronzer: string;
  cat_other: string;

  // Finishes
  finish_matte: string;
  finish_satin: string;
  finish_dewy: string;
  finish_shimmer: string;
  finish_velvet: string;
  finish_glossy: string;

  // Undertones & Contrasts
  undertone_warm: string;
  undertone_cool: string;
  undertone_neutral: string;
  undertone_olive: string;
  contrast_low: string;
  contrast_medium: string;
  contrast_high: string;

  // Color Seasons
  season_warm_autumn: string;
  season_warm_spring: string;
  season_cool_winter: string;
  season_cool_summer: string;
  season_neutral_soft: string;
  season_neutral_bright: string;
  season_olive_deep: string;
  season_olive_soft: string;

  // Metals
  metal_gold: string;
  metal_rose_gold: string;
  metal_silver: string;
  metal_white_gold: string;
  metal_champagne_gold: string;
  metal_antique_bronze: string;

  // Avoid notes
  avoid_warm_1: string;
  avoid_warm_2: string;
  avoid_cool_1: string;
  avoid_cool_2: string;
  avoid_neutral_1: string;
  avoid_neutral_2: string;
  avoid_olive_1: string;
  avoid_olive_2: string;

  // Look Styles
  look_style_velvet_burgundy: string;
  look_style_soft_rose_glow: string;
  look_style_sunkissed_bronze: string;
  look_style_berry_espresso: string;
  look_style_champagne_editorial: string;
  look_style_mocha_satin: string;

  // Shade Names
  shade_base_luminous: string;
  shade_base_velvet: string;
  shade_blush_rosewood: string;
  shade_blush_peach: string;
  shade_blush_berry: string;
  shade_blush_terracotta: string;
  shade_blush_mauve: string;
  shade_eye_champagne: string;
  shade_eye_taupe: string;
  shade_eye_plum: string;
  shade_eye_bronze: string;
  shade_eye_cocoa: string;
  shade_eye_slate: string;
  shade_liner_espresso: string;
  shade_liner_obsidian: string;
  shade_lip_velvet_berry: string;
  shade_lip_cinnamon: string;
  shade_lip_rose_nude: string;
  shade_lip_cherry: string;
  shade_lip_fig: string;
  shade_lip_terracotta: string;
  shade_lip_mauve_silk: string;
  shade_lip_coral_tint: string;
  shade_lip_garnet: string;
  shade_lip_honey_nude: string;
  shade_glow_champagne: string;
  shade_glow_pearl: string;
  shade_glow_gold: string;
  shade_contour_cool_ash: string;
  shade_contour_soft_taupe: string;
  shade_contour_warm_sculpt: string;
  shade_contour_deep_sculpt: string;

  // Application Tips
  tip_base_dewy: string;
  tip_base_velvet: string;
  tip_blush_high: string;
  tip_blush_drape: string;
  tip_eye_soft: string;
  tip_eye_smoke: string;
  tip_liner_tightline: string;
  tip_lip_blur: string;
  tip_lip_gloss: string;
  tip_glow_points: string;
  tip_swatch_lip: string;
  tip_swatch_blush: string;
  tip_swatch_eye: string;
  tip_swatch_contour: string;
}

export type TranslationKey = keyof TranslationDictionary;

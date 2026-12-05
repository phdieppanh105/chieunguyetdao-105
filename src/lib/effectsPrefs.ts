import {EffectsPreferences} from '../types';

const STORAGE_KEY = 'moon-effects-prefs-v1';

export const DEFAULT_EFFECTS_PREFS: EffectsPreferences = {
  ambienceLevel: 'soft',
  shootingStars: true,
  fallingPetals: false,
  showBunnyParade: true,
  bunnyParadeSpeed: 'normal',
  clickSparkles: true,
  cardHoverGlow: true,
};

export function loadEffectsPrefs(): EffectsPreferences {
  if (typeof window === 'undefined') return DEFAULT_EFFECTS_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_EFFECTS_PREFS;
    const parsed = JSON.parse(raw) as Partial<EffectsPreferences>;
    return {
      ambienceLevel:
        parsed.ambienceLevel === 'off' ||
        parsed.ambienceLevel === 'soft' ||
        parsed.ambienceLevel === 'vivid'
          ? parsed.ambienceLevel
          : DEFAULT_EFFECTS_PREFS.ambienceLevel,
      shootingStars:
        typeof parsed.shootingStars === 'boolean'
          ? parsed.shootingStars
          : DEFAULT_EFFECTS_PREFS.shootingStars,
      fallingPetals:
        typeof parsed.fallingPetals === 'boolean'
          ? parsed.fallingPetals
          : DEFAULT_EFFECTS_PREFS.fallingPetals,
      showBunnyParade:
        typeof parsed.showBunnyParade === 'boolean'
          ? parsed.showBunnyParade
          : DEFAULT_EFFECTS_PREFS.showBunnyParade,
      bunnyParadeSpeed:
        parsed.bunnyParadeSpeed === 'calm' ||
        parsed.bunnyParadeSpeed === 'normal' ||
        parsed.bunnyParadeSpeed === 'lively'
          ? parsed.bunnyParadeSpeed
          : DEFAULT_EFFECTS_PREFS.bunnyParadeSpeed,
      clickSparkles:
        typeof parsed.clickSparkles === 'boolean'
          ? parsed.clickSparkles
          : DEFAULT_EFFECTS_PREFS.clickSparkles,
      cardHoverGlow:
        typeof parsed.cardHoverGlow === 'boolean'
          ? parsed.cardHoverGlow
          : DEFAULT_EFFECTS_PREFS.cardHoverGlow,
    };
  } catch {
    return DEFAULT_EFFECTS_PREFS;
  }
}

export function saveEffectsPrefs(prefs: EffectsPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

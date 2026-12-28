// Shared UI flags; server authorization remains mandatory.
const mode=process.env.EXPO_PUBLIC_ACADEMY_MODE;
export const ACADEMY_STAGING=mode==='staging';
export const ACADEMY_PREVIEW_ONLY=mode!=='staging'&&mode!=='production';
export const ACADEMY_ENABLED=!ACADEMY_PREVIEW_ONLY&&process.env.EXPO_PUBLIC_ACADEMY_ENABLED==='true';
export const KANAE_ENABLED=!ACADEMY_PREVIEW_ONLY&&process.env.EXPO_PUBLIC_KANAE_ENABLED==='true';
export const CLASSROOM_ENABLED=ACADEMY_ENABLED&&process.env.EXPO_PUBLIC_CLASSROOM_ENABLED==='true';
export const ACADEMY_TUTOR_ENABLED=ACADEMY_ENABLED&&process.env.EXPO_PUBLIC_ACADEMY_TUTOR_ENABLED==='true';
export const KANAE_AI_ENABLED=KANAE_ENABLED&&process.env.EXPO_PUBLIC_KANAE_AI_ENABLED==='true';

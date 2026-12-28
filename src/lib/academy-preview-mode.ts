// Fail closed: unconfigured QA builds stay offline. Production may only be built
// after staging acceptance, with the explicit production setting.
const mode=process.env.EXPO_PUBLIC_ACADEMY_MODE;
export const ACADEMY_STAGING=mode==='staging';
export const ACADEMY_PREVIEW_ONLY=mode!=='staging'&&mode!=='production';

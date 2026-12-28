// Native/hosted release guard as well as the web build wrapper. Expo app.json stays canonical.
const {validateReleaseEnvironment}=require('./scripts/release-env.cjs');
module.exports=({config})=>{
  if(process.env.VERCEL_ENV||process.env.EAS_BUILD_PROFILE) validateReleaseEnvironment(process.env);
  // EAS does not invoke the web sanitizing wrapper, so unused project variables must be absent.
  if(process.env.EAS_BUILD_PROFILE && process.env.EAS_BUILD_PROFILE!=='production' && (process.env.EXPO_PUBLIC_SUPABASE_URL||process.env.EXPO_PUBLIC_SUPABASE_KEY))throw new Error('[STUDIO 8] EAS preview must not include production project variables.');
  if(process.env.EAS_BUILD_PROFILE==='production'&&(process.env.EXPO_PUBLIC_ACADEMY_STAGING_URL||process.env.EXPO_PUBLIC_ACADEMY_STAGING_KEY))throw new Error('[STUDIO 8] EAS production must not include staging project variables.');
  return config;
};

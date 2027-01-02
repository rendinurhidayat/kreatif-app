import {Buffer} from 'node:buffer';
export const STAGING_URL='https://fneckwebimonaxwxzbfl.supabase.co';
export const PRODUCTION_URL='https://mbhmotjjpxbwfnknkzxv.supabase.co';
const FIXTURE_URL='http://127.0.0.1:54321';
export function academyBuildConfig(args,source){
 const fixture=args.includes('--local-test'),production=args.includes('--production-build');
 if(fixture&&production)throw Error('Cannot combine fixture and production');
 if(production&&(source.STUDIO8_ACADEMY_RELEASE_APPROVED!=='1'||source.VERCEL_ENV!=='production'))throw Error('Production build not approved or not on production target');
 if(!production&&source.VERCEL_ENV==='production')throw Error('Staging build cannot target Vercel production');
 const mode=production?'production':'staging',expected=production?PRODUCTION_URL:fixture?FIXTURE_URL:STAGING_URL;
 const url=production?source.EXPO_PUBLIC_SUPABASE_URL:source.EXPO_PUBLIC_ACADEMY_STAGING_URL;
 const key=production?source.EXPO_PUBLIC_SUPABASE_KEY:source.EXPO_PUBLIC_ACADEMY_STAGING_KEY;
 if(url!==expected||!key)throw Error('Academy build refused: wrong or missing environment configuration');
 if(key.startsWith('sb_secret_'))throw Error('Private key forbidden');
 if(key.split('.').length===3){
  const claims=JSON.parse(Buffer.from(key.split('.')[1],'base64url'));
  if(claims.role!=='anon')throw Error('Only anon key allowed');
  if(!fixture&&claims.ref!==new URL(expected).hostname.split('.')[0])throw Error('Key project ref mismatch');
 }else if(!fixture&&!key.startsWith('sb_publishable_'))throw Error('Only publishable key allowed');
 const env={...source,EXPO_PUBLIC_ACADEMY_MODE:mode,EXPO_NO_TELEMETRY:'1',CI:'1'};
 if(production){delete env.EXPO_PUBLIC_ACADEMY_STAGING_URL;delete env.EXPO_PUBLIC_ACADEMY_STAGING_KEY;}
 else{delete env.EXPO_PUBLIC_SUPABASE_URL;delete env.EXPO_PUBLIC_SUPABASE_KEY;}
 return {env,mode,fixture,production};
}

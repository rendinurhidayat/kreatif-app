// Build-time release guard. Public project hosts are identifiers, not credentials.
// Hosted QA never connects to production. Local test mode may use loopback only.
const PROD = 'mbhmotjjpxbwfnknkzxv.supabase.co';
const STAGING = 'fneckwebimonaxwxzbfl.supabase.co';
const boolKeys = ['EXPO_PUBLIC_ACADEMY_ENABLED','EXPO_PUBLIC_KANAE_ENABLED','EXPO_PUBLIC_CLASSROOM_ENABLED','EXPO_PUBLIC_ACADEMY_TUTOR_ENABLED','EXPO_PUBLIC_KANAE_AI_ENABLED'];
const secretNames = ['EXPO_PUBLIC_SUPABASE_KEY','EXPO_PUBLIC_ACADEMY_STAGING_KEY'];
function cleanHost(value) {
  try {
    const u = new URL(value || '');
    if(u.username || u.password || u.search || u.hash || (u.pathname !== '/' && u.pathname !== '')) return null;
    return {host:u.hostname,protocol:u.protocol,port:u.port};
  } catch { return null; }
}
function fail(message) { throw new Error('[STUDIO 8 release guard] '+message); }
function validateReleaseEnvironment(input) {
  const env = {...input};
  const hosted = input.VERCEL_ENV || (input.EAS_BUILD_PROFILE==='production'?'production':input.EAS_BUILD_PROFILE==='preview'?'preview':'');
  const supplied = input.EXPO_PUBLIC_ACADEMY_MODE;
  const mode = supplied || 'demo';
  if(!['demo','preview','staging','production'].includes(mode)) fail('Mode tidak valid. Gunakan demo, staging, atau production.');
  const demo=mode==='demo'||mode==='preview';
  if(hosted==='production' && mode!=='production') fail('Build production wajib mode production; tidak boleh merilis demo atau staging.');
  if(hosted && hosted!=='production' && mode==='production') fail('Production mode dilarang di lingkungan non-production.');
  for(const k of boolKeys) if(input[k] && !['true','false'].includes(input[k])) fail(k+' harus true/false.');
  const features={
    academy:!demo&&input.EXPO_PUBLIC_ACADEMY_ENABLED==='true',
    kanae:!demo&&input.EXPO_PUBLIC_KANAE_ENABLED==='true',
    classroom:!demo&&input.EXPO_PUBLIC_CLASSROOM_ENABLED==='true',
    tutor:!demo&&input.EXPO_PUBLIC_ACADEMY_TUTOR_ENABLED==='true',
    kanaeAi:!demo&&input.EXPO_PUBLIC_KANAE_AI_ENABLED==='true',
  };
  if(!demo&&((features.classroom||features.tutor)&&!features.academy || features.kanaeAi&&!features.kanae)) fail('Aktifkan fitur induk terlebih dahulu.');
  if(features.classroom&&!input.EXPO_PUBLIC_CLASSROOM_CLIENT_ID) fail('Client ID Classroom belum dikonfigurasi.');
  const stage = mode==='staging';
  if(!demo) {
    const url=stage?input.EXPO_PUBLIC_ACADEMY_STAGING_URL:input.EXPO_PUBLIC_SUPABASE_URL;
    const key=stage?input.EXPO_PUBLIC_ACADEMY_STAGING_KEY:input.EXPO_PUBLIC_SUPABASE_KEY;
    const u=cleanHost(url);
    const loopback=!hosted&&stage&&u&&['127.0.0.1','localhost'].includes(u.host)&&u.protocol==='http:';
    const expected=stage?STAGING:PROD;
    if(!key||!u||(!loopback&&(u.host!==expected||u.protocol!=='https:'||u.port))) fail('Target database tidak cocok dengan mode '+mode+' atau key publik belum tersedia.');
    if(stage&&u.host===PROD) fail('Staging tidak boleh memakai database produksi.');
  }
  // Do not inline unused external project values in the bundle (including demo).
  const blank=(key)=>{env[key]='';};
  if(demo||stage){blank('EXPO_PUBLIC_SUPABASE_URL');blank(secretNames[0]);blank('EXPO_PUBLIC_VAPID_KEY');blank('EXPO_PUBLIC_WEB_URL');}
  if(demo||mode==='production'){blank('EXPO_PUBLIC_ACADEMY_STAGING_URL');blank(secretNames[1]);}
  if(!features.classroom)blank('EXPO_PUBLIC_CLASSROOM_CLIENT_ID');
  env.EXPO_PUBLIC_ACADEMY_MODE=demo?'demo':mode;
  boolKeys.forEach((k,i)=>{env[k]=[features.academy,features.kanae,features.classroom,features.tutor,features.kanaeAi][i]?'true':'false';});
  return {mode:demo?'demo':mode,features,env};
}
module.exports={validateReleaseEnvironment,PROD,STAGING};

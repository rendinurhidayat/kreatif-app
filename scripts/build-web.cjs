const {spawnSync}=require('node:child_process');
const {validateReleaseEnvironment}=require('./release-env.cjs');
try {
  const args=process.argv.slice(2);
  if(args.includes('--vercel-build')&&!['preview','production','development'].includes(process.env.VERCEL_ENV))throw new Error('[STUDIO 8 release guard] Lingkungan Vercel tidak diketahui. Build dibatalkan.');
  const {mode,features,env}=validateReleaseEnvironment(process.env);
  console.log('[STUDIO 8] web build mode:',mode,'features:',JSON.stringify(features));
  const result=spawnSync(process.execPath,[require.resolve('expo/bin/cli'),'export','--platform','web',...args.filter(a=>a!=='--vercel-build')],{env:{...env,EXPO_NO_TELEMETRY:'1',EXPO_NO_DOTENV:'1'},stdio:'inherit'});
  if(result.error) throw result.error;
  process.exitCode=result.status??1;
} catch(error){console.error(error.message);process.exitCode=1;}

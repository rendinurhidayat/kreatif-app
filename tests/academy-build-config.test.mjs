import test from 'node:test';
import assert from 'node:assert/strict';
import {academyBuildConfig,STAGING_URL,PRODUCTION_URL} from '../scripts/academy-build-config.mjs';
import {Buffer} from 'node:buffer';
const jwt=(ref,role='anon')=>'fixture.'+Buffer.from(JSON.stringify({ref,role})).toString('base64url')+'.fixture';
const stage={EXPO_PUBLIC_ACADEMY_STAGING_URL:STAGING_URL,EXPO_PUBLIC_ACADEMY_STAGING_KEY:jwt('fneckwebimonaxwxzbfl')};
const prod={EXPO_PUBLIC_SUPABASE_URL:PRODUCTION_URL,EXPO_PUBLIC_SUPABASE_KEY:jwt('mbhmotjjpxbwfnknkzxv')};
test('build guard isolates staging, fixture and explicit approved production metadata',()=>{
 const a=academyBuildConfig([],{...stage,...prod,VERCEL_ENV:'preview'});
 assert.equal(a.mode,'staging');assert.equal(a.env.EXPO_PUBLIC_SUPABASE_URL,undefined);
 assert.throws(()=>academyBuildConfig([],{...stage,VERCEL_ENV:'production'}),/cannot target/);
 assert.throws(()=>academyBuildConfig([],{...stage,EXPO_PUBLIC_ACADEMY_STAGING_URL:PRODUCTION_URL}),/wrong/);
 assert.throws(()=>academyBuildConfig([],{...stage,EXPO_PUBLIC_ACADEMY_STAGING_KEY:prod.EXPO_PUBLIC_SUPABASE_KEY}),/ref mismatch/);
 assert.throws(()=>academyBuildConfig([],{...stage,EXPO_PUBLIC_ACADEMY_STAGING_KEY:jwt('fneckwebimonaxwxzbfl','service_role')}),/Only anon/);
 assert.throws(()=>academyBuildConfig(['--production-build'],prod),/not approved/);
 assert.throws(()=>academyBuildConfig(['--production-build'],{...prod,STUDIO8_ACADEMY_RELEASE_APPROVED:'1',VERCEL_ENV:'preview'}),/not approved/);
 assert.throws(()=>academyBuildConfig(['--production-build','--local-test'],{}),/Cannot combine/);
 const fixture=academyBuildConfig(['--local-test'],{EXPO_PUBLIC_ACADEMY_STAGING_URL:'http://127.0.0.1:54321',EXPO_PUBLIC_ACADEMY_STAGING_KEY:'fixture'});
 assert.equal(fixture.fixture,true);assert.equal(fixture.mode,'staging');
 // Configuration-only test, no network or build with production keys.
 const p=academyBuildConfig(['--production-build'],{...prod,...stage,STUDIO8_ACADEMY_RELEASE_APPROVED:'1',VERCEL_ENV:'production'});
 assert.equal(p.mode,'production');assert.equal(p.env.EXPO_PUBLIC_ACADEMY_STAGING_URL,undefined);
});

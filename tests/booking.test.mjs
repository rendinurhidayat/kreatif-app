import test from 'node:test';
import assert from 'node:assert/strict';
import { contactError, dpAmount, isUuid, newSubmissionId, phoneDigits, scheduleError, validDate, validTime, wibToday } from '../src/lib/booking-validation.ts';
test('contact validation and Indonesian phone normalization',()=>{
  assert.equal(phoneDigits('0812-3456-7890'),'6281234567890');
  assert.equal(contactError('QA','081234567890','qa@example.test','Studio QA'),'');
  assert.match(contactError('QA','12','','Studio QA'),/WhatsApp/);
  assert.match(contactError('QA','081234567890','invalid','Studio QA'),/email/);
});
test('date and time validation is WIB and rejects invalid or reversed slots',()=>{
  assert.equal(validDate('2027-02-29'),false);assert.equal(validDate('2028-02-29'),true);
  assert.equal(validTime('24:01'),false);assert.equal(validTime('09:30'),true);
  const d=wibToday();assert.match(d,/^\d{4}-\d{2}-\d{2}$/);
  assert.equal(scheduleError(d,d,'09:00','11:00'),'');
  assert.notEqual(scheduleError(d,d,'11:00','09:00'),'');
});
test('invoice deposit rounds up and submission keys are cryptographic UUIDs',()=>{
  assert.equal(dpAmount(100001,30),30001);
  const a=newSubmissionId(),b=newSubmissionId();assert.ok(isUuid(a));assert.notEqual(a,b);
});

import { imageReferenceMime,MAX_REFERENCE_BYTES } from '../src/lib/booking-photo-validation.ts';
test('reference image types and 4 MB limit',()=>{
  assert.equal(imageReferenceMime(Uint8Array.from([255,216,255,0])),'image/jpeg');
  assert.equal(imageReferenceMime(Uint8Array.from([137,80,78,71,13,10,26,10])),'image/png');
  assert.equal(imageReferenceMime(Uint8Array.from([82,73,70,70,0,0,0,0,87,69,66,80])),'image/webp');
  assert.throws(()=>imageReferenceMime(new TextEncoder().encode('<svg/>')),/JPG/);
  assert.throws(()=>imageReferenceMime(new Uint8Array(MAX_REFERENCE_BYTES+1)),/4 MB/);
});

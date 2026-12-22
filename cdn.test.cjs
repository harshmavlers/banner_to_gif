const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {bundledScript} = vm.runInNewContext(fs.readFileSync('convert.js','utf8')+'\n;({bundledScript})',{URL});
test('Google Studio cached GSAP uses the matching local release', () => {
  const ref = '//s0.2mdn.net/ads/studio/cached_libs/gsap_3.11.5_min.js';
  assert.equal(bundledScript('https:'+ref),'gsap_3.11.5_min.js');
  assert.equal(bundledScript(ref+'?cache=1'),'gsap_3.11.5_min.js');
  assert.equal(bundledScript('gsap.min.js?v=3'),'gsap.min.js');
  assert.equal(bundledScript('https://example.com/plugin.js'),undefined);
});

test('resolve jQuery 3.7.1 without substituting other versions or plugins', () => {
  const ref = 'https://ajax.googleapis.com/ajax/libs/jquery/3.7.1/jquery.min.js';
  assert.equal(bundledScript(ref),'jquery-3.7.1.min.js');
  assert.equal(bundledScript('//code.jquery.com/jquery-3.7.1.js?v=1'),'jquery-3.7.1.min.js');
  assert.equal(bundledScript(ref.replace('3.7.1','3.6.0')),undefined);
  assert.equal(bundledScript(ref.replace('jquery.min','jquery.ui.min')),undefined);
});

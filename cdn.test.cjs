const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {gsapLibrary} = vm.runInNewContext(fs.readFileSync('convert.js','utf8')+'\n;({gsapLibrary})',{URL});
test('Google Studio cached GSAP uses the matching local release', () => {
  const ref = '//s0.2mdn.net/ads/studio/cached_libs/gsap_3.11.5_min.js';
  assert.equal(gsapLibrary('https:'+ref),'gsap_3.11.5_min.js');
  assert.equal(gsapLibrary(ref+'?cache=1'),'gsap_3.11.5_min.js');
  assert.equal(gsapLibrary('gsap.min.js?v=3'),'gsap.min.js');
  assert.equal(gsapLibrary('https://example.com/plugin.js'),undefined);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function worker() {
  let output;
  const ctx = {self:{}, ...require('gifenc'), Uint8Array, Uint8ClampedArray, Blob,
    postMessage: result => { output = result; }};
  vm.runInNewContext(fs.readFileSync('encoder.js','utf8').replace(/^import.*$/m,''),ctx);
  return data => {
    ctx.self.onmessage({data});
    return output;
  };
}

for (const preview of [false,true]) {
  test('stable background, moving object and repeated hold, preview='+preview, async () => {
    const send = worker();
    const frame = i => {
      const pixels = new Uint8ClampedArray(64*4);
      for (let x=0;x<64;x++) pixels.set([x*4,128,30,255],4*x);
      pixels.set([255,0,0,255],4*i);
      return {pixels,width:64,height:1,colors:32,lossy:0,delay:40,sampleCount:3};
    };
    if (preview) for(let i=0;i<3;i++) send({...frame(i),preview:true,endSamples:i===2});
    send(frame(0));
    send(frame(1));
    const gif = await send({...frame(1),last:true,endSamples:!preview}).arrayBuffer();
    const bytes = Buffer.from(gif);
    assert.equal(bytes.toString('ascii',0,6),'GIF89a');
    const gce = Buffer.from([0x21,0xf9,4]);
    const first = bytes.indexOf(gce);
    const second = bytes.indexOf(gce,first+1);
    assert.ok(first>0 && second>first);
    assert.equal(bytes.readUInt16LE(first+4),4);
    assert.equal(bytes.readUInt16LE(second+4),8);
    assert.equal(bytes[second+3]&1,1);
    assert.equal(bytes[second+17]&128,0);
    assert.equal(bytes.indexOf(gce,second+1),-1);
  });
}

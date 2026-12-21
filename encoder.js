import {GIFEncoder, quantize} from './gifenc.esm.js';

const gif = GIFEncoder();
const frames = [];
const samples = new Uint8Array(262144 * 4);
let used = 0;
let palette, lookup, previous, reference, pending;

// Sample across the timeline so that stationary colors do not shift as objects move.
function sample(pixels, count) {
  const n = Math.min(pixels.length / 4, Math.floor(samples.length / (4 * count)));
  const stride = pixels.length / (4 * n);
  for (let i = 0; i < n; i++) {
    const offset = Math.floor((i + 0.5) * stride) * 4;
    samples[used++] = pixels[offset];
    samples[used++] = pixels[offset+1];
    samples[used++] = pixels[offset+2];
    samples[used++] = 255;
  }
}

function prepare({colors, width, height}) {
  // Keep one index for transparent pixels in subsequent frames.
  palette = quantize(samples.slice(0,used), colors-1);
  palette.push([0,0,0]);
  lookup = new Int16Array(65536).fill(-1);
  previous = new Uint8Array(width * height);
  reference = new Uint8ClampedArray(width * height * 4);
}

// Cache the nearest palette entry for each RGB565 cell, using its center
// instead of whichever pixel happened to use the cell first.
function mapColor(r,g,b) {
  const key = ((r>>3)<<11) | ((g>>2)<<5) | (b>>3);
  if (lookup[key] >= 0) return lookup[key];
  r = (r & 248)+4;
  g = (g & 252)+2;
  b = (b & 248)+4;
  let best = Infinity, index = 0;
  for (let i=0; i<palette.length-1; i++) {
    const c = palette[i];
    const error = 2*(r-c[0])**2 + 3*(g-c[1])**2 + (b-c[2])**2;
    if (error < best) { best = error; index = i; }
  }
  lookup[key] = index;
  return index;
}

function flush() {
  if (pending) gif.writeFrame(pending.indices,pending.width,pending.height,pending.options);
}

function encode({pixels,width,height,delay,lossy}) {
  const first = !pending;
  const transparentIndex = palette.length-1;
  const indices = new Uint8Array(previous.length);
  const tolerance = Math.round(lossy/8);
  let changes = 0;
  for (let i=0,j=0; i<indices.length; i++,j+=4) {
    const r=pixels[j], g=pixels[j+1], b=pixels[j+2];
    // Compare with the last committed color so slow fades still accumulate.
    if (!first && Math.abs(reference[j]-r)<=tolerance &&
        Math.abs(reference[j+1]-g)<=tolerance && Math.abs(reference[j+2]-b)<=tolerance) {
      indices[i] = transparentIndex;
      continue;
    }
    const index = mapColor(r,g,b);
    if (!first && previous[i]===index) {
      indices[i] = transparentIndex;
      continue;
    }
    reference[j]=r;
    reference[j+1]=g;
    reference[j+2]=b;
    indices[i]=previous[i]=index;
    changes++;
  }
  if (!changes && pending.options.delay + delay <= 655350) {
    pending.options.delay += delay;
    return;
  }
  flush();
  pending = {indices,width,height,options:{
    palette:first ? palette : null, transparent:!first, transparentIndex,
    dispose:1, delay, repeat:0, colorDepth:Math.max(2,Math.ceil(Math.log2(palette.length)))
  }};
}

self.onmessage = ({data}) => {
  if (!palette) {
    sample(data.pixels,data.sampleCount);
    if (!data.preview) frames.push(data);
    if (data.endSamples) {
      prepare(data);
      for (let i=0;i<frames.length;i++) {
        encode(frames[i]);
        frames[i]=null;
      }
    }
  } else encode(data);
  if (data.last) {
    flush();
    gif.finish();
    postMessage(new Blob([gif.bytesView()],{type:'image/gif'}));
  } else postMessage(null);
};

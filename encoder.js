import {GIFEncoder, quantize, applyPalette} from './gifenc.esm.js';
const gif = GIFEncoder();
onmessage = ({data}) => {
  const {pixels,width,height,colors,lossy,delay,last} = data;
  const step = 1 + Math.round(lossy / 10);
  if (step > 1) {
    for (let i=0;i<pixels.length;i++) {
      if (i%4 !== 3) pixels[i] = Math.round(pixels[i]/step)*step;
    }
  }
  const palette = quantize(pixels,colors);
  gif.writeFrame(applyPalette(pixels,palette),width,height,{palette,delay,repeat:0});
  if (last) {
    gif.finish();
    postMessage(new Blob([gif.bytesView()],{type:'image/gif'}));
  } else postMessage(null);
};

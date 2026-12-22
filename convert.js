async function readBanners(files) {
  const results = [];
  let size = 0;
  for (const file of files) {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.values(zip.files).filter(entry => !entry.name.startsWith('__MACOSX/'));
    const pages = entries.filter(entry => !entry.dir && /\.html?$/i.test(entry.name));
    for (const entry of entries) {
      if (entry.dir) continue;
      size += entry._data.uncompressedSize;
      if (size > 128*1024*1024) throw Error('Expanded files exceed 128 MB.');
      if (!pages.includes(entry)) continue;
      const html = await entry.async('string');
      const gwd = /<gwd-(?:page|google-ad|genericad)\b/i.test(html);
      if (!/(^|\/)index\.html$/i.test(entry.name) && !gwd && pages.length !== 1) continue;
      const dir = (entry.name.split('/').at(-2) || file.name.slice(0,-4)).replace(/[^a-z0-9_. -]/gi,'_');
      const dims = dir.match(/(\d+)x(\d+)/i) || html.match(/width\s*=\s*(\d+),\s*height\s*=\s*(\d+)/i)
        || entry.name.match(/(\d+)x(\d+)/i)
        || (gwd && html.match(/\.gwd-page-size\s*\{[^}]*?width:\s*(\d+)px;[^}]*?height:\s*(\d+)px/i));
      const width = Number(dims?.[1]), height = Number(dims?.[2]);
      if (!width || !height || width*height>2073600 || Math.max(width,height)>4096)
        throw Error('Check dimensions for '+dir+' (use WxH or ad.size).');
      if (results.some(b=>b.dir===dir)) throw Error('Duplicate banner name: '+dir);
      results.push({dir,width,height,html,zip,path:entry.name});
    }
  }
  if (!results.length) throw Error('No banner HTML file found.');
  return results;
}

async function bannerDocument({html,zip,path}) {
  const types = {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',
    svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',js:'text/javascript',css:'text/css'};
  const local = (ref,base) => {
    const url = new URL(ref,'https://banner.invalid/'+base);
    return url.hostname==='banner.invalid' && zip.file(decodeURIComponent(url.pathname.slice(1)));
  };
  async function asset(ref,base) {
    if (/^(data:|#)/i.test(ref)) return ref;
    const file = local(ref,base);
    if (!file) throw Error('Include this asset in the ZIP: '+ref);
    const mime = types[file.name.split('.').pop().toLowerCase()] || 'application/octet-stream';
    return 'data:'+mime+';base64,'+await file.async('base64');
  }
  async function styles(css,base) {
    for (const [match,ref] of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi))
      css = css.replace(match,'url("'+await asset(ref,base)+'")');
    return css;
  }
  const doc = new DOMParser().parseFromString(html,'text/html');
  doc.querySelectorAll('base,meta[http-equiv],link:not([rel="stylesheet"])').forEach(el=>el.remove());
  for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) {
    const file = local(link.getAttribute('href'),path);
    if (!file) throw Error('Bundle stylesheets locally.');
    const style = doc.createElement('style');
    style.textContent = await styles(await file.async('string'),file.name);
    link.replaceWith(style);
  }
  for (const style of doc.querySelectorAll('style')) style.textContent = await styles(style.textContent,path);
  for (const el of doc.querySelectorAll('[style]')) el.setAttribute('style',await styles(el.getAttribute('style'),path));
  for (const el of doc.querySelectorAll('gwd-image[source],gwd-img[source],[data-gwd-source]')) {
    const attr = el.hasAttribute('data-gwd-source') ? 'data-gwd-source' : 'source';
    const ref = el.getAttribute(attr);
    if (ref) el.setAttribute(attr,await asset(ref,path));
  }
  for (const el of doc.querySelectorAll('img[src],script[src]')) {
    const ref = el.getAttribute('src');
    if (!ref && el.hasAttribute('data-gwd-source')) continue;
    el.removeAttribute('integrity');
    const bundled = el.tagName === 'SCRIPT' && !local(ref,path) && bundledScript(ref);
    el.src = bundled ? await library(bundled) : await asset(ref,path);
  }
  const policy = "default-src 'none'; script-src data: 'unsafe-inline'; style-src data: 'unsafe-inline'; img-src data: blob:; font-src data:; frame-src about:; form-action 'none'; base-uri 'none'";
  return '<!doctype html><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+
    '<script src="'+await library('html-to-image.js')+'"></script><script src="'+await library('capture.js')+'"></script>'+
    doc.head.innerHTML+doc.body.outerHTML;
}

function bundledScript(ref) {
  const url = new URL(ref, 'https://banner.invalid/');
  if (!['https:', 'http:'].includes(url.protocol)) return;
  const key = url.host + url.pathname;
  if (Object.hasOwn(bannerScripts,key)) return bannerScripts[key];
  if (/\/gsap(\.min)?\.js$/i.test(url.pathname)) return 'gsap.min.js';
}

const libraryCache = new Map();
function library(name) {
  if (!libraryCache.has(name)) libraryCache.set(name,fetch(name).then(async response=>{
    if (!response.ok) throw Error('Missing '+name);
    return new Promise((resolve,reject)=>{
      const reader = new FileReader();
      reader.onload = ()=>resolve(reader.result);
      reader.onerror = reject;
      response.blob().then(blob=>reader.readAsDataURL(new Blob([blob],{type:'text/javascript'})),reject);
    });
  }));
  return libraryCache.get(name);
}

async function renderBanner(banner, settings, signal) {
  const {width,height} = banner;
  const {fps,colors,lossy,maxDuration,repeatDelay} = settings;
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;border:0;pointer-events:none';
  frame.width = width;
  frame.height = height;
  frame.srcdoc = await bannerDocument(banner);
  signal.throwIfAborted();
  const worker = new Worker('encoder.js',{type:'module'});
  document.body.append(frame);
  try {
    return await new Promise((resolve,reject)=>{
      let count,hold,index=0,timer,preview=false,sampleCount;
      const request = () => {
        clearTimeout(timer);
        timer = setTimeout(()=>reject(Error('Banner timed out. Check scripts and assets.')),30000);
        const position = preview ? Math.round(index*(count-1)/(sampleCount-1)) : index;
        frame.contentWindow.postMessage({width,height,time:position/fps},'*');
      };
      const receive = ({source,data}) => {
        if (source!==frame.contentWindow || !data) return;
        if (data.error) return reject(Error(String(data.error)));
        if (!count && typeof data.duration==='number') {
          const seconds = Math.min(60,maxDuration || data.duration || 15);
          count = Math.max(1,Math.round(seconds*fps));
          // For large exports, sample first instead of buffering all decoded frames.
          preview = count*width*height*4 > 128*1024*1024;
          sampleCount = preview ? Math.min(24,count) : count;
          if (preview) appendLog('Sampling banner colors…','dim');
          hold = repeatDelay ?? (maxDuration ? 0 : data.hold);
          request();
        } else if (count && data.pixels instanceof Uint8ClampedArray && data.pixels.length===width*height*4) {
          const last = !preview && index===count-1;
          const delay = 10*(Math.round((index+1)*100/fps)-Math.round(index*100/fps))+(last?hold*1000:0);
          worker.postMessage({pixels:data.pixels,width,height,colors,lossy,delay,last,preview,sampleCount,
            endSamples:index===sampleCount-1},[data.pixels.buffer]);
        }
      };
      worker.onmessage = ({data})=>{
        index++;
        if (preview) {
          if (index===sampleCount) { index=0; preview=false; }
          request();
          return;
        }
        if (index%20===0 || data) appendLog(banner.dir+' · '+index+'/'+count+' frames','dim');
        if (data) resolve(data);
        else request();
      };
      worker.onerror = e=>reject(Error(e.message || 'GIF encoding failed'));
      const cancel = ()=>reject(Error('Conversion cancelled'));
      signal.addEventListener('abort',cancel);
      window.addEventListener('message',receive);
      timer = setTimeout(()=>reject(Error('Banner failed to load.')),30000);
      frame.cleanup = ()=>{
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        window.removeEventListener('message',receive);
      };
    });
  } finally {
    frame.cleanup?.();
    frame.remove();
    worker.terminate();
  }
}

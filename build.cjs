const fs = require('node:fs');
fs.mkdirSync('dist', {recursive:true});
for (const file of ['index.html','app.js','styles.css','convert.js','encoder.js','capture.js',
  'node_modules/jszip/dist/jszip.min.js','node_modules/html-to-image/dist/html-to-image.js',
  'node_modules/gifenc/dist/gifenc.esm.js','node_modules/gsap/dist/gsap.min.js']) {
  fs.copyFileSync(file,'dist/'+file.split('/').pop());
}

// Generate only exact, known URL mappings. The browser fetches the local
// file for a matching script only when a banner references it.
const scripts = {};
function bundle(source, file, paths) {
  fs.copyFileSync('node_modules/'+source,'dist/'+file);
  for (const path of paths) {
    scripts[path] = file;
    scripts[path.replace(/\.min\.js$/,'.js')] = file;
  }
}
for (const pkg of Object.keys(require('./package.json').dependencies)) {
  if (!/^(gsap|jquery)(-\d+)?$/.test(pkg)) continue;
  const v = require('./node_modules/'+pkg+'/package.json').version;
  if (pkg.startsWith('jquery')) {
    bundle(pkg+'/dist/jquery.min.js', 'jquery-'+v+'.min.js', [
      'ajax.googleapis.com/ajax/libs/jquery/'+v+'/jquery.min.js',
      'code.jquery.com/jquery-'+v+'.min.js',
      'cdnjs.cloudflare.com/ajax/libs/jquery/'+v+'/jquery.min.js',
      'cdn.jsdelivr.net/npm/jquery@'+v+'/dist/jquery.min.js',
      'unpkg.com/jquery@'+v+'/dist/jquery.min.js'
    ]);
    continue;
  }
  const plugins = ['gsap','CSSRulePlugin','CustomEase','EasePack','EaselPlugin','Flip',
    'MotionPathPlugin','PixiPlugin','ScrollTrigger','ScrollToPlugin','TextPlugin',
    'DrawSVGPlugin','MorphSVGPlugin','SplitText','ScrambleTextPlugin'];
  for (const plugin of plugins) {
    const name = plugin+'.min.js';
    const source = pkg+'/dist/'+name;
    if (!fs.existsSync('node_modules/'+source)) continue;
    const file = plugin+'_'+v+'_min.js';
    bundle(source,file,[
      's0.2mdn.net/ads/studio/cached_libs/'+file,
      'cdnjs.cloudflare.com/ajax/libs/gsap/'+v+'/'+name,
      'cdn.jsdelivr.net/npm/gsap@'+v+'/dist/'+name,
      'unpkg.com/gsap@'+v+'/dist/'+name
    ]);
  }
}
bundle('createjs/builds/1.0.0/createjs.min.js','createjs-1.0.0.min.js',[
  'code.createjs.com/1.0.0/createjs.min.js',
  'cdn.jsdelivr.net/npm/createjs@1.0.1/builds/1.0.0/createjs.min.js'
]);
bundle('animejs/lib/anime.min.js','anime-3.2.2.min.js',[
  'cdnjs.cloudflare.com/ajax/libs/animejs/3.2.2/anime.min.js',
  'cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.min.js',
  'unpkg.com/animejs@3.2.2/lib/anime.min.js'
]);
bundle('lottie-web/build/player/lottie.min.js','lottie-5.12.2.min.js',[
  'cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js',
  'cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js',
  'unpkg.com/lottie-web@5.12.2/build/player/lottie.min.js'
]);
fs.writeFileSync('dist/libraries.js','const bannerScripts = '+JSON.stringify(scripts)+';');
const notices = [];
for (const pkg of Object.keys(require('./package.json').dependencies)) {
  const dir = 'node_modules/'+pkg+'/';
  const license = fs.readdirSync(dir).find(name=>/^license(\.md|\.txt)?$/i.test(name));
  notices.push(pkg+'\n'+(license ? fs.readFileSync(dir+license,'utf8') : require('./'+dir+'package.json').license));
}
fs.writeFileSync('dist/THIRD-PARTY.txt',notices.join('\n\n'));

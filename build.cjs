const fs = require('node:fs');
fs.mkdirSync('dist', {recursive:true});
for (const file of ['index.html','app.js','styles.css','convert.js','encoder.js','capture.js',
  'node_modules/jszip/dist/jszip.min.js','node_modules/html-to-image/dist/html-to-image.js',
  'node_modules/gifenc/dist/gifenc.esm.js','node_modules/gsap/dist/gsap.min.js']) {
  fs.copyFileSync(file,'dist/'+file.split('/').pop());
}
fs.copyFileSync('node_modules/gsap-3115/dist/gsap.min.js','dist/gsap_3.11.5_min.js');
fs.copyFileSync('node_modules/jquery/dist/jquery.min.js','dist/jquery-3.7.1.min.js');

# Browser banner converter

For personal or non-commercial Vercel Hobby use. From this folder run
`npx vercel login` then `npx vercel --prod`. Choose your Hobby account,
create a new project and accept the current folder. For Git imports choose
vercel-site as the root if importing the full repository. The included
vercel.json builds dist with npm run build. No server or environment keys needed.

To preview locally run npm ci, npm run build and npx serve dist.

Use a current desktop Chrome browser. Open trusted ZIP files only. Banner scripts
execute locally inside sandboxed frames. Include index.html, local scripts,
styles and images. Specify dimensions in the folder or ZIP name (300x250)
or an ad.size meta tag. Standard gsap.min.js CDN references use the bundled copy.
External dependencies, dynamic file loading and complex canvas or video animations
may fail. Check the preview. Browser encoding uses a shared palette and transparent
deltas and may produce larger files than the Docker version.

## Animation library support

Run `npm run build && node --test *.test.cjs` to build the local library map and run tests.
The converter replaces recognized script tags with matching local builds.
See build.cjs for hostnames and paths. Include other dependencies in the ZIP.

- GSAP 3.11.5, 3.12.2, 3.12.5, 3.13.0 and 3.15.1, including MotionPathPlugin,
  TextPlugin, EasePack and other plugins available in each release. Unrecognized
  gsap.js and gsap.min.js paths fall back to the default bundled version.
- jQuery 3.6.0, 3.6.4, 3.7.0 and 3.7.1.
- Anime.js 3.2.2 with running animation tracks.
- Lottie Web 5.12.2 with embedded animationData and inline assets.
- CreateJS 1.0.0 with a global stage and TweenJS tracks or an Adobe Animate
  exportRoot timeline. Externally loaded media and manifests may fail.
- Google Web Designer local HTML exports with CSS animation. Include local scripts,
  styles and images. A single HTML file may have any name. Ad server integrations,
  external runtimes and interactive timelines may require a self-contained export.

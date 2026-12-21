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

// Runs inside an opaque-origin frame. Only raster data leaves the frame.
addEventListener('load', async () => {
  const send = (message, transfer=[]) => parent.postMessage(message,'*',transfer);
  try {
    await document.fonts.ready;
    await new Promise(resolve=>setTimeout(resolve,100));
    const timeline = window.gsap?.globalTimeline;
    const children = timeline?.getChildren(false,true,true) || [];
    timeline?.pause();
    const animations = document.getAnimations();
    animations.forEach(a=>a.pause());
    const duration = Math.max(0,...children.map(a=>a.startTime()+a.duration()),
      ...animations.map(a=>a.effect.getComputedTiming().duration/1000 || 0));
    const hold = Math.max(0,...children.map(a=>a.repeatDelay()));
    const target = document.querySelector('.banner-box,#banner,#banner-box,#container,.container,#ad,#banner-wrap,.banner') || document.body;
    addEventListener('message', async event => {
      if (event.source !== parent) return;
      try {
        const {time,width,height} = event.data;
        timeline?.seek(time,false);
        animations.forEach(a=>a.currentTime=time*1000);
        const canvas = await htmlToImage.toCanvas(target,{width,height,pixelRatio:1,backgroundColor:"white",
          skipAutoScale:true});
        const pixels = canvas.getContext('2d').getImageData(0,0,width,height).data;
        send({pixels},[pixels.buffer]);
      } catch (error) { send({error:error.message}); }
    });
    send({duration,hold});
  } catch (error) { send({error:error.message}); }
});

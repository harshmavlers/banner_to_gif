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
    const animeTracks = Array.isArray(window.anime?.running) ? [...window.anime.running] : [];
    animeTracks.forEach(track=>track.pause());
    const lotties = window.lottie?.getRegisteredAnimations?.() || [];
    lotties.forEach(player=>player.pause());
    const stage = window.createjs && window.stage?.canvas ? window.stage : null;
    const root = stage && window.exportRoot;
    const rate = root?.framerate || window.createjs?.Ticker?.framerate || 24;
    const tweens = [];
    if (stage) {
      stage.tickOnUpdate = false;
      // The pinned CreateJS 1.0.0 runtime keeps active TweenJS tracks in a linked list.
      for (let t=window.createjs.Tween?._tweenHead; t; t=t._next) tweens.push(t);
      tweens.forEach(t=>t.paused=true);
    }
    const duration = Math.max(0,
      ...animeTracks.map(track=>track.duration/1000),
      ...lotties.map(player=>player.getDuration() || 0),
      ...tweens.map(t=>t.duration/(t.useTicks ? rate : 1000)),
      (root?.totalFrames || 0)/rate,...children.map(a=>a.startTime()+a.duration()),
      ...animations.map(a=>a.effect.getComputedTiming().duration/1000 || 0));
    const hold = Math.max(0,...children.map(a=>a.repeatDelay()));
    const target = document.querySelector('.banner-box,#banner,#banner-box,#container,.container,#ad,#banner-wrap,.banner') || document.body;
    addEventListener('message', async event => {
      if (event.source !== parent) return;
      try {
        const {time,width,height} = event.data;
        timeline?.seek(time,false);
        animations.forEach(a=>a.currentTime=time*1000);
        animeTracks.forEach(track=>track.seek(time*1000));
        lotties.forEach(player=>player.goToAndStop(Math.min(player.totalFrames-1,time*player.frameRate),true));
        if (stage) {
          tweens.forEach(t=>t.setPosition(time*(t.useTicks ? rate : 1000),true,true));
          root?.gotoAndStop?.(Math.min(root.totalFrames-1,Math.floor(time*rate)));
          stage.update();
        }
        const canvas = await htmlToImage.toCanvas(target,{width,height,pixelRatio:1,backgroundColor:"white",
          skipAutoScale:true});
        const pixels = canvas.getContext('2d').getImageData(0,0,width,height).data;
        send({pixels},[pixels.buffer]);
      } catch (error) { send({error:error.message}); }
    });
    send({duration,hold});
  } catch (error) { send({error:error.message}); }
});

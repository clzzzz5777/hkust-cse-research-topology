(() => {
  'use strict';

  // A quiet, fixed background keeps camera motion easy to distinguish from
  // relationships. The texture never moves independently of the page.
  function paint(ctx, width, height) {
    ctx.save();
    ctx.fillStyle = '#080f1d';
    ctx.fillRect(0, 0, width, height);
    ctx.scale(width, height);
    const wash = (x,y,r,color) => {
      const ink = ctx.createRadialGradient(x,y,0,x,y,r);
      ink.addColorStop(0,color);
      ink.addColorStop(1,'rgba(8,15,29,0)');
      ctx.fillStyle=ink;
      ctx.fillRect(0,0,1,1);
    };
    wash(.49,.48,.64,'rgba(28,68,117,.51)');
    wash(.72,.37,.43,'rgba(22,100,117,.24)');
    wash(.3,.62,.43,'rgba(61,50,130,.17)');
    ctx.restore();

    let seed = 71;
    const random=()=> (seed = (seed * 16807) % 2147483647)/2147483647;
    const count = Math.min(390,Math.floor(width*height/2800));
    ctx.save();
    for(let i=0;i<count;i++) {
      ctx.fillStyle='rgba(190,220,255,'+(.07+random()*.24)+')';
      ctx.beginPath();
      ctx.arc(random()*width,random()*height,.3+.62*random(),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  window.AtlasNightSky = {paint};
})();

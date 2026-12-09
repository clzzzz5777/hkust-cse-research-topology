(function () {
  'use strict';

  // Static marks belong to the backdrop; only foreground records are interactive.
  const marks = [
    [.08,.15], [.21,.08], [.39,.19], [.65,.12], [.88,.22],
    [.14,.36], [.33,.31], [.73,.28], [.94,.43], [.04,.56],
    [.22,.61], [.59,.69], [.79,.53], [.11,.82], [.35,.88],
    [.51,.79], [.68,.93], [.84,.75], [.96,.87]
  ];

  function paint(ctx, width, height) {
    const x = width * .53, y = height * .46;
    const ink = ctx.createRadialGradient(x, y, 0, x, y, width * .64);
    ink.addColorStop(0, '#101c2a');
    ink.addColorStop(.6, '#0d1723');
    ink.addColorStop(1, '#0a121d');
    ctx.save();
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(160,180,200,.23)';
    for (const [u, v] of marks) {
      ctx.beginPath();
      ctx.arc(u * width, v * height, .72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  window.AtlasNightSky = {paint};
})();

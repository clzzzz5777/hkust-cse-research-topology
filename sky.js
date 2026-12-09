(function () {
  'use strict';

  // The star field is an illustration. Only the foreground renderer creates
  // selectable records or research links. The sky is painted once per engine.
  const TAU = 2 * Math.PI;
  const SEED = 0x735e2ad1;
  function randomSource(seed) {
    return function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function interstellarClouds(ctx, width, height) {
    // Dust has structure at much larger scales than the pin-sharp stars, so a
    // separate, smaller exposure suffices even for the 2,800 px image export.
    const imageWidth = Math.min(300, width);
    const imageHeight = Math.max(1, Math.round(imageWidth * height / width));
    const layer = ctx.canvas.ownerDocument.createElement('canvas');
    layer.width = imageWidth;
    layer.height = imageHeight;
    const surface = layer.getContext('2d');
    const exposure = surface.createImageData(imageWidth, imageHeight);
    const pixels = exposure.data;
    const rng = randomSource(SEED);
    const grid = new Float32Array(256 * 256);
    for (let i = 0; i < grid.length; i++) grid[i] = rng();

    function noise(x, y) {
      const i = Math.floor(x), j = Math.floor(y);
      let u = x - i, v = y - j;
      u *= u * (3 - 2 * u);
      v *= v * (3 - 2 * v);
      const left = i & 255, right = (i + 1) & 255;
      const top = (j & 255) << 8, bottom = ((j + 1) & 255) << 8;
      const a = grid[top + left] * (1 - u) + grid[top + right] * u;
      const b = grid[bottom + left] * (1 - u) + grid[bottom + right] * u;
      return a + (b - a) * v;
    }
    function clouds(x, y) {
      return noise(x, y) * .51 + noise(2.13 * x + 51, 2.07 * y + 12) * .27
        + noise(4.23 * x + 78, 4.1 * y + 93) * .14 + noise(9.1 * x + 11, 8.4 * y + 7) * .08;
    }
    function ridge(distance, width) {
      const t = distance / width;
      return Math.exp(-t * t);
    }
    for (let row = 0; row < imageHeight; row++) {
      const y = (row + .5) / imageHeight;
      for (let col = 0; col < imageWidth; col++) {
        const x = (col + .5) / imageWidth;
        const offset = 4 * (row * imageWidth + col);
        const centerline = .89 - .76 * x - .103 * Math.sin(2.2 * x);
        const distance = y - centerline;
        const axis = x * .83 - y * .53;
        const inArm = Math.abs(distance) < .43;
        const turbulence = inArm ? clouds(axis * 7 + 18, distance * 12 + 29) : .5;
        const folded = distance + (turbulence - .5) * .12;
        const texture = inArm ? clouds(axis * 10 + 12 + turbulence, folded * 21 + 41) : .4;
        // Two uneven banks of starlight bracket a winding, opaque dust lane.
        const lower = ridge(folded - .057, .105);
        const upper = ridge(folded + .058, .064);
        const path = ridge(folded + .013 + .015 * Math.sin(19 * axis), .019 + .016 * turbulence);
        const shelf = .36 + .64 * ridge(x - .19, .23) + .70 * ridge(x - .82, .24);
        const centralFalloff = 1 - .46 * ridge(x - .51, .20) * ridge(y - .49, .18);
        const bank = Math.max(0, .53 * lower + .59 * upper - .57 * path);
        const structure = Math.max(.05, (1.50 * texture + .66 * turbulence - .57));
        const emission = 1.36 * bank * shelf * structure * centralFalloff;
        const veil = ridge(folded, .25) * (.24 + .40 * turbulence);
        const lavender = .3 + .66 * ridge(x - .80, .27);
        const vignette = Math.max(.32, 1 - .43 * (1.9 * (x - .51)) ** 2 - .52 * (1.9 * (y - .47)) ** 2);
        const grain = rng() - .5;
        pixels[offset]     = 3.0 + vignette * (2 + 3.8 * veil + emission * (22 + 15 * lavender)) + grain;
        pixels[offset + 1] = 5.5 + vignette * (3 + 5.8 * veil + emission * (32 - 2 * lavender)) + grain;
        pixels[offset + 2] = 12.0 + vignette * (4 + 11 * veil + emission * (49 + 15 * lavender)) + grain;
        pixels[offset + 3] = 255;
      }
    }
    surface.putImageData(exposure, 0, 0);
    ctx.drawImage(layer, 0, 0, width, height);
  }

  function stars(ctx, width, height) {
    const rng = randomSource(SEED ^ 0xa674bc32);
    const tones = ['169,193,223', '203,211,233', '154,176,221', '234,212,184', '180,173,212'];
    const scale = Math.min(width / 1536, height / 1024);
    function star(x, y, radius, tone, luminosity) {
      ctx.fillStyle = 'rgba(' + tone + ',' + luminosity + ')';
      ctx.beginPath();
      ctx.arc(x * width, y * height, radius * scale, 0, TAU);
      ctx.fill();
    }
    // A quiet foreground around the central sun leaves its label and halo clear.
    function clearance(x, y) {
      return 1 - .58 * Math.exp(-(((x - .5) / .20) ** 2 + ((y - .5) / .18) ** 2));
    }
    function fieldStar(x, y, population) {
      const magnitude = Math.pow(rng(), 3.9);
      const palette = rng();
      const color = palette < .37 ? 0 : palette < .68 ? 1 : palette < .86 ? 2 : palette < .94 ? 3 : 4;
      const r = .38 + .83 * magnitude;
      const lum = (.33 + .44 * magnitude) * population * clearance(x, y);
      star(x, y, r, tones[color], lum);
      if (magnitude > .976) star(x, y, r * 2.15, tones[color], lum * .064);
    }
    for (let i = 0; i < 1230; i++) fieldStar(rng(), rng(), .94);
    // Stars in the distant disk cluster in associations along the galactic plane.
    for (let i = 0; i < 42; i++) {
      const x = (rng() * 1.15) - .075;
      const y = .89 - .76 * x - .103 * Math.sin(2.2 * x) + (rng() - .5) * .26;
      const count = 14 + Math.floor(rng() * 34);
      const spread = .02 + rng() * .085;
      for (let j = 0; j < count; j++) {
        const a = TAU * rng();
        const r = Math.sqrt(-2 * Math.log(Math.max(.0001, rng()))) * spread;
        const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
        fieldStar(x + dx, y - dx * .62 + dy * .39, .58 + .27 * rng());
      }
    }

    // A few distant, fixed bright stars show small, optically aligned spikes.
    // Their pale pinpricks are deliberately smaller than every data marker.
    function beacon(x, y, size, rgb) {
      ctx.save();
      ctx.translate(width * x, height * y);
      ctx.scale(scale * size, scale * size);
      const glow = ctx.createRadialGradient(0, 0, .3, 0, 0, 7.2);
      glow.addColorStop(0, 'rgba(' + rgb + ',.54)');
      glow.addColorStop(.19, 'rgba(' + rgb + ',.23)');
      glow.addColorStop(.49, 'rgba(' + rgb + ',.049)');
      glow.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-7.2, -7.2, 14.4, 14.4);
      ctx.rotate(-.19);
      for (let k = 0; k < 4; k++) {
        const length = k % 2 === 0 ? 5.5 : 3.9;
        const spike = ctx.createLinearGradient(0, 0, length, 0);
        spike.addColorStop(0, 'rgba(' + rgb + ',.68)');
        spike.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = spike;
        ctx.beginPath();
        ctx.moveTo(0, -.65); ctx.lineTo(length, 0); ctx.lineTo(0, .65); ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
      ctx.fillStyle = 'rgba(238,241,250,.9)';
      ctx.beginPath(); ctx.arc(0, 0, .89, 0, TAU); ctx.fill();
      ctx.restore();
    }
    beacon(.135, .37, .88, '164,193,238');
    beacon(.255, .775, .85, '210,191,180');
    beacon(.617, .191, 1.11, '185,190,238');
    beacon(.812, .306, .81, '218,210,230');
    beacon(.878, .753, .80, '162,197,225');
  }

  function paint(ctx, width, height) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    interstellarClouds(ctx, width, height);
    stars(ctx, width, height);
    ctx.restore();
  }
  window.AtlasNightSky = {paint};
})();

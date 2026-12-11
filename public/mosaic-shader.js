// Monochrome Black-and-White Chunked-Pixel Mosaic Shader (Zero Dependencies)
// Renders procedural cybersecurity scenes quantized into stark B&W pixel blocks with 4x4 Bayer dithering.

(function () {
  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  // Quantize luminance [0..1] into crisp monochrome grayscale levels with Bayer dithering
  function shadePixel(lum, gx, gy, levels = 5) {
    const threshold = (BAYER4[gy & 3][gx & 3] + 0.5) / 16.0;
    const scaled = Math.max(0, Math.min(1, lum)) * (levels - 1);
    const q = Math.floor(scaled + threshold - 0.5);
    const clamped = Math.max(0, Math.min(levels - 1, q));
    return Math.round((clamped / (levels - 1)) * 255);
  }

  // Procedural fragment shader fields (returns luminance 0..1)
  const SCENES = {
    // Isometric 3D vault + cryptographic rings
    vault(u, v, t) {
      const cx = u - 0.5;
      const cy = (v - 0.5) * 0.7;
      const r = Math.hypot(cx, cy);
      const ang = Math.atan2(cy, cx);
      // Rotating hexagonal vault lock geometry
      const hex = Math.cos(6 * (ang + t * 0.25)) * 0.04;
      const ring1 = Math.exp(-Math.pow((r - 0.28 + hex) * 26, 2));
      const ring2 = Math.exp(-Math.pow((r - 0.14 - hex * 0.5) * 32, 2));
      // Rotating isometric square core
      const ca = Math.cos(t * 0.45), sa = Math.sin(t * 0.45);
      const rx = cx * ca - cy * sa;
      const ry = cx * sa + cy * ca;
      const box = Math.max(Math.abs(rx), Math.abs(ry));
      const core = box < 0.095 ? 0.85 : 0;
      const grid = (Math.sin(u * 26 + t * 0.8) * Math.cos(v * 18 - t * 0.6)) * 0.12 + 0.08;
      return Math.min(1, grid + ring1 * 0.85 + ring2 * 0.75 + core);
    },

    // Flowing quantum entropy / OTP wave interference
    wave(u, v, t) {
      const w1 = Math.sin(u * 14 + t * 1.4) * Math.cos(v * 9 - t * 0.9);
      const w2 = Math.sin((u * 9 - v * 11) + t * 1.1);
      const w3 = Math.cos(Math.hypot(u - 0.5, v - 0.5) * 18 - t * 2.0);
      const val = (w1 * 0.4 + w2 * 0.3 + w3 * 0.3) * 0.5 + 0.42;
      return Math.max(0, Math.min(1, val));
    },

    // Security Agent radar sweep + concentric watchtower shield
    shield(u, v, t) {
      const cx = u - 0.5;
      const cy = (v - 0.5) * 0.85;
      const r = Math.hypot(cx, cy);
      let ang = Math.atan2(cy, cx);
      const sweep = ((ang - t * 1.35) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const beam = r < 0.42 ? Math.exp(-sweep * 2.4) * 0.9 : 0;
      const rings =
        Math.exp(-Math.pow((r - 0.14) * 40, 2)) * 0.7 +
        Math.exp(-Math.pow((r - 0.28) * 40, 2)) * 0.6 +
        Math.exp(-Math.pow((r - 0.40) * 40, 2)) * 0.5;
      const cross = (Math.abs(cx) < 0.008 || Math.abs(cy) < 0.008) && r < 0.42 ? 0.35 : 0;
      return Math.min(1, 0.04 + beam + rings + cross);
    },

    // 3D meridian globe / 1,000-node quorum lattice
    network(u, v, t) {
      const cx = (u - 0.5) * 2.1;
      const cy = (v - 0.5) * 2.1;
      const r2 = cx * cx + cy * cy;
      if (r2 > 0.88) {
        return Math.max(0, Math.sin(u * 40 + t) * Math.sin(v * 40 - t) * 0.08);
      }
      const z = Math.sqrt(Math.max(0.001, 0.88 - r2));
      const lon = Math.atan2(cx, z) + t * 0.45;
      const lat = Math.asin(Math.max(-1, Math.min(1, cy / Math.sqrt(0.88))));
      const mer = Math.pow(Math.abs(Math.cos(lon * 6)), 14);
      const par = Math.pow(Math.abs(Math.cos(lat * 6)), 14);
      const rim = Math.pow(1 - z, 2.2) * 0.55;
      const light = Math.max(0, cx * -0.4 + cy * -0.3 + z * 0.85) * 0.42;
      return Math.min(1, light + mer * 0.65 + par * 0.55 + rim);
    },
  };

  function initMosaicCanvas(canvas) {
    if (canvas.dataset.mosaicBound) return;
    canvas.dataset.mosaicBound = "1";

    const sceneName = canvas.dataset.mosaic || "vault";
    const blockSize = Number(canvas.dataset.block || 7);
    const gap = Number(canvas.dataset.gap || 1);
    const fn = SCENES[sceneName] || SCENES.vault;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(120, Math.floor(rect.width));
      height = Math.max(72, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
    }

    resize();
    window.addEventListener("resize", resize);

    let lastFrame = 0;
    function render(now) {
      requestAnimationFrame(render);
      // 24fps gives an authentic, crisp cybersecurity shader cadence with low CPU
      if (now - lastFrame < 42) return;
      lastFrame = now;
      if (!width || !height) return;

      const t = now * 0.001;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      const cols = Math.ceil(width / blockSize);
      const rows = Math.ceil(height / blockSize);
      const drawSize = Math.max(1, blockSize - gap);

      for (let gy = 0; gy < rows; gy++) {
        const v = (gy + 0.5) / rows;
        for (let gx = 0; gx < cols; gx++) {
          const u = (gx + 0.5) / cols;
          const lum = fn(u, v, t);
          const c = shadePixel(lum, gx, gy, 5);
          if (c > 12) {
            ctx.fillStyle = `rgb(${c},${c},${c})`;
            ctx.fillRect(gx * blockSize, gy * blockSize, drawSize, drawSize);
          }
        }
      }
    }

    requestAnimationFrame(render);
  }

  // Inject reusable SVG mosaic filter for static images if needed
  function injectSvgFilter() {
    if (document.getElementById("bw-mosaic-svg-defs")) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "bw-mosaic-svg-defs";
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.innerHTML = `
      <defs>
        <filter id="bw-mosaic" x="0%" y="0%" width="100%" height="100%">
          <feColorMatrix type="saturate" values="0" result="gray"/>
          <feFlood x="2" y="2" height="1" width="1"/>
          <feComposite width="6" height="6"/>
          <feTile result="a"/>
          <feComposite in="gray" in2="a" operator="in"/>
          <feMorphology operator="dilate" radius="3"/>
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
  }

  window.initMosaicShaders = function () {
    injectSvgFilter();
    document.querySelectorAll("canvas[data-mosaic]").forEach(initMosaicCanvas);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", window.initMosaicShaders);
  } else {
    window.initMosaicShaders();
  }
})();

((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.renderer = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const DEFAULT_THEME = {
    sky0: "#1c5a57",
    sky1: "#164840",
    sky2: "#0e312b",
    sky3: "#091f1b",
    sunHalo: "rgba(255, 240, 185, 0.34)",
    accent: "#6ef0d2",
    accentAlt: "#f4c95d"
  };

  function drawConservatoryGlass(ctx, WIDTH, HEIGHT, elapsed, theme, reducedMotion) {
    const t = theme || DEFAULT_THEME;
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, t.sky0);
    sky.addColorStop(0.28, t.sky1);
    sky.addColorStop(0.68, t.sky2);
    sky.addColorStop(1, t.sky3);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const sunHalo = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.14,
      20,
      WIDTH * 0.5,
      HEIGHT * 0.22,
      WIDTH * 0.62
    );
    sunHalo.addColorStop(0, t.sunHalo);
    sunHalo.addColorStop(0.4, "rgba(110, 240, 210, 0.12)");
    sunHalo.addColorStop(1, "rgba(12, 40, 34, 0)");
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle parallax distant fern silhouettes behind glass
    ctx.save();
    ctx.fillStyle = "rgba(8, 28, 23, 0.32)";
    for (let i = 0; i < 7; i++) {
      const baseX = 70 + i * 130;
      const sway = reducedMotion ? 0 : Math.sin(elapsed * 0.4 + i) * 6;
      const h = 115 + (i % 3) * 38;
      ctx.beginPath();
      ctx.moveTo(baseX - 24, HEIGHT - 84);
      ctx.quadraticCurveTo(baseX + sway - 14, HEIGHT - 84 - h * 0.6, baseX + sway, HEIGHT - 84 - h);
      ctx.quadraticCurveTo(baseX + sway + 14, HEIGHT - 84 - h * 0.6, baseX + 24, HEIGHT - 84);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Animated diagonal sunbeams filtering through the glass roof
    ctx.save();
    const beamCount = reducedMotion ? 2 : 4;
    for (let i = 0; i < beamCount; i++) {
      const sway = reducedMotion ? 0 : Math.sin(elapsed * 0.35 + i * 1.4) * 18;
      const x = 140 + i * 195 + sway;
      const beamGrad = ctx.createLinearGradient(x, 0, x + 120, HEIGHT);
      beamGrad.addColorStop(0, "rgba(255, 246, 200, 0.10)");
      beamGrad.addColorStop(0.6, "rgba(160, 250, 220, 0.04)");
      beamGrad.addColorStop(1, "rgba(160, 250, 220, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(x - 36, 0);
      ctx.lineTo(x + 44, 0);
      ctx.lineTo(x + 190, HEIGHT);
      ctx.lineTo(x + 65, HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Arched glass conservatory wall & roof frame
    ctx.save();
    const paneCount = 6;
    const paneW = WIDTH / paneCount;
    for (let i = 0; i < paneCount; i++) {
      const x = i * paneW;
      const paneGrad = ctx.createLinearGradient(x, 0, x + paneW, HEIGHT * 0.72);
      paneGrad.addColorStop(0, "rgba(220, 255, 245, 0.08)");
      paneGrad.addColorStop(0.5, "rgba(130, 225, 205, 0.03)");
      paneGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = paneGrad;
      ctx.fillRect(x + 2, 0, paneW - 4, HEIGHT - 84);
    }

    ctx.strokeStyle = "rgba(168, 224, 210, 0.22)";
    ctx.lineWidth = 3;
    for (let i = 1; i < paneCount; i++) {
      const x = i * paneW;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT - 84);
      ctx.stroke();
    }

    ctx.lineWidth = 2.5;
    for (const y of [96, 230, 375]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    // Ornate Victorian arched glass dome ribbing
    ctx.strokeStyle = "rgba(202, 245, 232, 0.30)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, 130, WIDTH * 0.56, 130, 0, Math.PI, 0, false);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, 130, WIDTH * 0.34, 98, 0, Math.PI, 0, false);
    ctx.stroke();

    // Tiled stone/brass floor ledge
    const floorGrad = ctx.createLinearGradient(0, HEIGHT - 84, 0, HEIGHT);
    floorGrad.addColorStop(0, "#1c3b34");
    floorGrad.addColorStop(0.15, "#152f29");
    floorGrad.addColorStop(1, "#0a1916");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, HEIGHT - 84, WIDTH, 84);

    // Subtle brass tile seams
    ctx.strokeStyle = "rgba(244, 201, 93, 0.12)";
    ctx.lineWidth = 1;
    for (let x = 60; x < WIDTH; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, HEIGHT - 84);
      ctx.lineTo(x + (x - WIDTH / 2) * 0.08, HEIGHT);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(244, 201, 93, 0.38)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT - 84);
    ctx.lineTo(WIDTH, HEIGHT - 84);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlower(ctx, x, y, petalCount, radius, color, centerColor, sway) {
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.fillStyle = color;
    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(radius * 0.65, 0, radius * 0.55, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLeafCluster(ctx, x, y, scale, flip, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway * 0.03);
    ctx.scale(flip ? -scale : scale, scale);
    const leaves = [
      { a: -0.9, rx: 14, ry: 44, c: "#1e6e53" },
      { a: -0.45, rx: 15, ry: 52, c: "#288966" },
      { a: 0.0, rx: 13, ry: 56, c: "#34a678" },
      { a: 0.45, rx: 14, ry: 48, c: "#237a5b" },
      { a: 0.9, rx: 12, ry: 40, c: "#1b634b" }
    ];
    for (const l of leaves) {
      ctx.save();
      ctx.rotate(l.a);
      ctx.fillStyle = l.c;
      ctx.beginPath();
      ctx.ellipse(0, -l.ry * 0.65, l.rx, l.ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(180, 255, 220, 0.2)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -l.ry * 1.1);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHangingVines(ctx, elapsed, reducedMotion) {
    const anchors = [58, 155, 285, 615, 745, 842];
    ctx.save();
    anchors.forEach((ax, idx) => {
      const length = 75 + (idx % 3) * 34;
      const sway = reducedMotion ? 0 : Math.sin(elapsed * 1.1 + idx * 1.3) * 8;
      ctx.strokeStyle = "#2b8d68";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.quadraticCurveTo(ax + sway * 0.6, length * 0.5, ax + sway, length);
      ctx.stroke();
      for (let i = 1; i <= 4; i++) {
        const t = i / 4.2;
        const lx = ax + sway * t * t;
        const ly = length * t;
        const side = i % 2 === 0 ? 1 : -1;
        ctx.fillStyle = i % 2 === 0 ? "#38b382" : "#26825f";
        ctx.beginPath();
        ctx.ellipse(lx + side * 8, ly, 9, 5, side * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      if (idx % 2 === 1) {
        drawFlower(ctx, ax + sway, length + 4, 5, 8, idx === 1 ? "#ff8fa3" : "#f7c86a", "#fff7d6", 0);
      }
    });
    ctx.restore();
  }

  function drawLabDecorations(ctx, WIDTH, HEIGHT, elapsed, reducedMotion) {
    ctx.save();
    const swayL = reducedMotion ? 0 : Math.sin(elapsed * 1.2) * 3;
    drawLeafCluster(ctx, 76, HEIGHT - 76, 1.05, false, swayL);
    drawFlower(ctx, 52, HEIGHT - 134, 6, 10, "#ff7e8f", "#ffe599", swayL * 0.5);
    drawFlower(ctx, 102, HEIGHT - 122, 5, 9, "#c49bff", "#fff0a8", swayL * 0.6);

    ctx.fillStyle = "#8e5138";
    ctx.beginPath();
    ctx.moveTo(46, HEIGHT - 82);
    ctx.lineTo(106, HEIGHT - 82);
    ctx.lineTo(96, HEIGHT - 34);
    ctx.lineTo(56, HEIGHT - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a86245";
    ctx.fillRect(42, HEIGHT - 88, 68, 10);

    const swayR = reducedMotion ? 0 : Math.sin(elapsed * 1.05 + 1.4) * 3;
    drawLeafCluster(ctx, WIDTH - 76, HEIGHT - 76, 1.1, true, swayR);
    drawFlower(ctx, WIDTH - 104, HEIGHT - 138, 6, 10, "#ffd166", "#fff8dc", swayR * 0.5);
    drawFlower(ctx, WIDTH - 52, HEIGHT - 124, 5, 9, "#ff87ab", "#ffe8a3", swayR * 0.6);

    ctx.fillStyle = "#8e5138";
    ctx.beginPath();
    ctx.moveTo(WIDTH - 106, HEIGHT - 82);
    ctx.lineTo(WIDTH - 46, HEIGHT - 82);
    ctx.lineTo(WIDTH - 56, HEIGHT - 34);
    ctx.lineTo(WIDTH - 96, HEIGHT - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a86245";
    ctx.fillRect(WIDTH - 110, HEIGHT - 88, 68, 10);

    // Glowing Erlenmeyer flask
    const fx = 166;
    const fy = HEIGHT - 54;
    ctx.fillStyle = "rgba(110, 240, 210, 0.25)";
    ctx.strokeStyle = "rgba(210, 255, 245, 0.58)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - 7, fy - 42);
    ctx.lineTo(fx - 7, fy - 24);
    ctx.lineTo(fx - 22, fy);
    ctx.lineTo(fx + 22, fy);
    ctx.lineTo(fx + 7, fy - 24);
    ctx.lineTo(fx + 7, fy - 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(110, 240, 210, 0.62)";
    ctx.beginPath();
    ctx.moveTo(fx - 13, fy - 14);
    ctx.lineTo(fx - 20, fy - 2);
    ctx.lineTo(fx + 20, fy - 2);
    ctx.lineTo(fx + 13, fy - 14);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      const bProg = (elapsed * 0.65 + i * 0.33) % 1;
      const bx = fx - 5 + i * 5 + (reducedMotion ? 0 : Math.sin(elapsed * 3 + i) * 2);
      const by = fy - 6 - bProg * 30;
      ctx.fillStyle = `rgba(220, 255, 248, ${0.75 * (1 - bProg)})`;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Specimen jar
    const jx = WIDTH - 166;
    const jy = HEIGHT - 54;
    ctx.fillStyle = "rgba(244, 201, 93, 0.16)";
    ctx.strokeStyle = "rgba(220, 255, 245, 0.55)";
    ctx.lineWidth = 2;
    ctx.fillRect(jx - 16, jy - 40, 32, 40);
    ctx.strokeRect(jx - 16, jy - 40, 32, 40);
    ctx.fillStyle = "#c99f49";
    ctx.fillRect(jx - 19, jy - 46, 38, 7);
    ctx.fillStyle = "rgba(110, 240, 210, 0.72)";
    ctx.beginPath();
    ctx.ellipse(jx, jy - 18 + (reducedMotion ? 0 : Math.sin(elapsed * 1.8) * 2), 6, 12, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Brass test-tube rack
    const tx = WIDTH - 236;
    const ty = HEIGHT - 54;
    ctx.strokeStyle = "#c99f49";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(tx - 18, ty - 26, 36, 26);
    const tubeColors = ["#ff8fa3", "#6ef0d2", "#f4c95d"];
    tubeColors.forEach((col, i) => {
      const rx = tx - 10 + i * 10;
      ctx.fillStyle = "rgba(220, 255, 245, 0.22)";
      ctx.fillRect(rx - 3, ty - 34, 6, 28);
      ctx.fillStyle = col;
      ctx.fillRect(rx - 2.5, ty - 20 + (i % 2) * 3, 5, 13 - (i % 2) * 3);
    });
    ctx.restore();
  }

  function drawBrassRings(ctx, WIDTH, HEIGHT, elapsed, reducedMotion) {
    ctx.save();
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const r = 105 + i * 88 + (reducedMotion ? 0 : Math.sin(elapsed * 0.9 + i) * 12);
      ctx.strokeStyle = i % 2 === 0
        ? "rgba(110, 240, 210, 0.14)"
        : "rgba(244, 201, 93, 0.12)";
      ctx.beginPath();
      ctx.arc(WIDTH / 2, HEIGHT / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Compass ticks on outer brass dial
    ctx.strokeStyle = "rgba(244, 201, 93, 0.18)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + (reducedMotion ? 0 : elapsed * 0.04);
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2 + Math.cos(a) * 188, HEIGHT / 2 + Math.sin(a) * 188);
      ctx.lineTo(WIDTH / 2 + Math.cos(a) * 198, HEIGHT / 2 + Math.sin(a) * 198);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    DEFAULT_THEME,
    drawConservatoryGlass,
    drawHangingVines,
    drawLabDecorations,
    drawBrassRings
  };
});

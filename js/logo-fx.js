/* ==========================================================
   IEB Studio — Interactive 6-Mode Logo Engine
   0 = Original      (Clean original + liquid dispersion)
   1 = Liquid Glass  (Real 3D glass panes, cursor light source + frost fog)
   2 = Paper Sketch  (Clean architectural ink & parallel hatching + graphite smudge)
   3 = Blueprint     (3D Z-elevation of pixels/quadrants toward viewer + CAD callouts)
   4 = ASCII         (Strict uniform monospace grid + cursor scramble)
   5 = Pixel Mosaic  (3D beveled pixel blocks with wave elevation & rotation)
   ========================================================== */

(function () {
    const MODES = [
        { id: 'normal', label: 'ORIGINAL' },
        { id: 'liquid-glass', label: 'LIQUID GLASS' },
        { id: 'sketch', label: 'PAPER SKETCH' },
        { id: 'blueprint', label: 'BLUEPRINT' },
        { id: 'ascii', label: 'ASCII' },
        { id: 'mosaic', label: 'PIXEL MOSAIC' }
    ];

    const LOGICAL_SIZE = 320;
    const SAMPLE_SIZE = 220;
    const STEP = 4;
    const ASCII_STEP = 8; // Strict uniform grid for ASCII
    const ASCII_POOL = ['@', '#', '%', '&', '*', '+', '=', ':', '0', '1', '/', '?'];

    let modeIndex = 0; // Starts in ORIGINAL
    let particles = [];
    let asciiCells = [];
    let ready = false;
    let shockwave = null;

    const pointer = {
        x: -9999,
        y: -9999,
        sx: LOGICAL_SIZE * 0.5, // Smoothed light-source position
        sy: LOGICAL_SIZE * 0.5,
        vx: 0,
        vy: 0,
        active: false
    };

    function floodFillBackground(data, w, h) {
        const bg = new Uint8Array(w * h);
        const queue = [];
        const isNearWhite = (idx) => {
            const o = idx * 4;
            return data[o + 3] < 20 || (data[o] > 236 && data[o + 1] > 236 && data[o + 2] > 236);
        };

        const seeds = [0, w - 1, (h - 1) * w, h * w - 1];
        for (const s of seeds) {
            if (isNearWhite(s) && !bg[s]) {
                bg[s] = 1;
                queue.push(s);
            }
        }

        let head = 0;
        while (head < queue.length) {
            const curr = queue[head++];
            const cx = curr % w;
            const cy = (curr / w) | 0;

            if (cx > 0) { const n = curr - 1; if (!bg[n] && isNearWhite(n)) { bg[n] = 1; queue.push(n); } }
            if (cx < w - 1) { const n = curr + 1; if (!bg[n] && isNearWhite(n)) { bg[n] = 1; queue.push(n); } }
            if (cy > 0) { const n = curr - w; if (!bg[n] && isNearWhite(n)) { bg[n] = 1; queue.push(n); } }
            if (cy < h - 1) { const n = curr + w; if (!bg[n] && isNearWhite(n)) { bg[n] = 1; queue.push(n); } }
        }
        return bg;
    }

    function buildParticles(img) {
        const off = document.createElement('canvas');
        off.width = SAMPLE_SIZE;
        off.height = SAMPLE_SIZE;
        const octx = off.getContext('2d', { willReadFrequently: true });
        octx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        octx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

        const imgData = octx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const data = imgData.data;
        const bg = floodFillBackground(data, SAMPLE_SIZE, SAMPLE_SIZE);

        const pad = 26;
        const drawSpan = LOGICAL_SIZE - pad * 2;
        const scale = drawSpan / SAMPLE_SIZE;
        const cellSize = STEP * scale;

        const list = [];
        for (let y = 0; y < SAMPLE_SIZE; y += STEP) {
            for (let x = 0; x < SAMPLE_SIZE; x += STEP) {
                const idx = y * SAMPLE_SIZE + x;
                if (bg[idx]) continue;

                const o = idx * 4;
                const r = data[o];
                const g = data[o + 1];
                const b = data[o + 2];
                const a = data[o + 3];
                if (a < 30) continue;

                let isEdge = false;
                const neighbors = [[x - STEP, y], [x + STEP, y], [x, y - STEP], [x, y + STEP]];
                for (const [nx, ny] of neighbors) {
                    if (nx < 0 || nx >= SAMPLE_SIZE || ny < 0 || ny >= SAMPLE_SIZE) {
                        isEdge = true;
                        break;
                    }
                    const nIdx = ny * SAMPLE_SIZE + nx;
                    if (bg[nIdx]) {
                        isEdge = true;
                        break;
                    }
                    const no = nIdx * 4;
                    const diff = Math.abs(r - data[no]) + Math.abs(g - data[no + 1]) + Math.abs(b - data[no + 2]);
                    if (diff > 110) {
                        isEdge = true;
                        break;
                    }
                }

                const hx = pad + x * scale;
                const hy = pad + y * scale;
                const isDark = r < 45 && g < 45 && b < 45;
                const isWhite = r > 220 && g > 220 && b > 220;

                list.push({
                    gx: x,
                    gy: y,
                    hx,
                    hy,
                    x: hx,
                    y: hy,
                    vx: 0,
                    vy: 0,
                    z: 0,
                    vz: 0,
                    fog: 0,
                    rot: 0,
                    vrot: 0,
                    r,
                    g,
                    b,
                    size: cellSize * 0.92,
                    isEdge,
                    isDark,
                    isWhite,
                    seed: Math.random() * Math.PI * 2
                });
            }
        }
        particles = list;

        // Build strict uniform ASCII grid
        const aList = [];
        for (let gy = ASCII_STEP * 0.5; gy < LOGICAL_SIZE; gy += ASCII_STEP) {
            for (let gx = ASCII_STEP * 0.5; gx < LOGICAL_SIZE; gx += ASCII_STEP) {
                const sx = Math.round((gx - pad) / scale);
                const sy = Math.round((gy - pad) / scale);
                if (sx < 0 || sx >= SAMPLE_SIZE || sy < 0 || sy >= SAMPLE_SIZE) continue;
                const idx = sy * SAMPLE_SIZE + sx;
                if (bg[idx]) continue;

                const o = idx * 4;
                const r = data[o];
                const g = data[o + 1];
                const b = data[o + 2];
                const a = data[o + 3];
                if (a < 30) continue;

                const isDark = r < 45 && g < 45 && b < 45;
                const isWhite = r > 220 && g > 220 && b > 220;
                const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                const baseGlyph = isDark ? ':' : (isWhite ? '+' : (lum > 0.6 ? '#' : '@'));

                aList.push({
                    hx: gx,
                    hy: gy,
                    r,
                    g,
                    b,
                    isDark,
                    baseGlyph,
                    glyph: baseGlyph,
                    hot: 0,
                    seed: (gx * 0.13 + gy * 0.29)
                });
            }
        }
        asciiCells = aList;
        ready = true;
    }

    function updatePhysics(modeId, time) {
        // Smooth cursor light position
        if (pointer.active) {
            pointer.sx += (pointer.x - pointer.sx) * 0.18;
            pointer.sy += (pointer.y - pointer.sy) * 0.18;
        } else {
            pointer.sx += (LOGICAL_SIZE * 0.5 - pointer.sx) * 0.04;
            pointer.sy += (LOGICAL_SIZE * 0.5 - pointer.sy) * 0.04;
        }

        if (modeId === 'ascii') {
            const radius = 64;
            const rSq = radius * radius;
            const bucket = Math.floor(time / 65);
            for (let i = 0; i < asciiCells.length; i++) {
                const c = asciiCells[i];
                if (pointer.active) {
                    const dx = c.hx - pointer.x;
                    const dy = c.hy - pointer.y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < rSq) {
                        const charIdx = Math.abs(Math.floor(bucket + c.seed * 7 + i * 0.41)) % ASCII_POOL.length;
                        c.glyph = ASCII_POOL[charIdx];
                        c.hot = 1 - Math.sqrt(dSq) / radius;
                    } else {
                        c.glyph = c.baseGlyph;
                        c.hot *= 0.85;
                    }
                } else {
                    c.glyph = c.baseGlyph;
                    c.hot *= 0.88;
                }
            }
            if (shockwave) {
                shockwave.r += 9.5;
                if (shockwave.r > 220) shockwave = null;
            }
            return;
        }

        const radius = 78;
        const rSq = radius * radius;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];

            // Mode 1: Liquid Glass -> Stationary glass pane + fog condensation & light source
            if (modeId === 'liquid-glass') {
                p.x += (p.hx - p.x) * 0.2;
                p.y += (p.hy - p.y) * 0.2;
                if (pointer.active) {
                    const d = Math.hypot(p.hx - pointer.x, p.hy - pointer.y);
                    if (d < 56) {
                        p.fog = Math.min(1, p.fog + (1 - d / 56) * 0.14);
                    }
                }
                p.fog *= 0.985; // Condensation slowly clears
                continue;
            }

            // Mode 3: Blueprint -> 3D Z-elevation toward viewer on hover (no X/Y scatter)
            if (modeId === 'blueprint') {
                p.x += (p.hx - p.x) * 0.22;
                p.y += (p.hy - p.y) * 0.22;
                let targetZ = 0;
                if (pointer.active) {
                    const d = Math.hypot(p.hx - pointer.x, p.hy - pointer.y);
                    if (d < 86) {
                        targetZ = Math.pow(1 - d / 86, 1.5) * 26;
                    }
                }
                p.vz = (p.vz + (targetZ - p.z) * 0.18) * 0.76;
                p.z += p.vz;
                continue;
            }

            // Mode 2: Paper Sketch -> Clean drawing; subtle graphite smudge/lift under cursor
            if (modeId === 'sketch') {
                if (pointer.active) {
                    const dx = p.x - pointer.x;
                    const dy = p.y - pointer.y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < 42 * 42 && dSq > 0.01) {
                        const d = Math.sqrt(dSq);
                        const falloff = 1 - d / 42;
                        p.vx += (dx / d) * falloff * 1.4 + pointer.vx * 0.08 * falloff;
                        p.vy += (dy / d) * falloff * 1.4 + pointer.vy * 0.08 * falloff;
                    }
                }
                p.vx = (p.vx + (p.hx - p.x) * 0.08) * 0.8;
                p.vy = (p.vy + (p.hy - p.y) * 0.08) * 0.8;
                p.x += p.vx;
                p.y += p.vy;
                continue;
            }

            // Mode 0 (Original) & Mode 5 (Pixel Mosaic) -> Liquid dispersion + mosaic 3D tilt/pop
            if (pointer.active) {
                const dx = p.x - pointer.x;
                const dy = p.y - pointer.y;
                const dSq = dx * dx + dy * dy;
                if (dSq < rSq && dSq > 0.01) {
                    const d = Math.sqrt(dSq);
                    const falloff = 1 - d / radius;
                    const force = falloff * falloff * 5.4;
                    const nx = dx / d;
                    const ny = dy / d;
                    p.vx += nx * force - ny * force * 0.3 + pointer.vx * 0.17 * falloff;
                    p.vy += ny * force + nx * force * 0.3 + pointer.vy * 0.17 * falloff;
                    if (modeId === 'mosaic') {
                        p.vrot += (pointer.vx - pointer.vy) * 0.016 * falloff;
                        p.vz += falloff * 1.2;
                    }
                }
            }

            if (shockwave) {
                const dx = p.x - shockwave.x;
                const dy = p.y - shockwave.y;
                const d = Math.hypot(dx, dy) || 1;
                if (Math.abs(d - shockwave.r) < 24) {
                    const push = 1.2 * (1 - shockwave.r / 220);
                    p.vx += (dx / d) * push;
                    p.vy += (dy / d) * push;
                }
            }

            p.vx = (p.vx + (p.hx - p.x) * 0.056) * 0.83;
            p.vy = (p.vy + (p.hy - p.y) * 0.056) * 0.83;
            p.x += p.vx;
            p.y += p.vy;

            p.vrot = (p.vrot + (-p.rot * 0.08)) * 0.84;
            p.rot += p.vrot;
            p.vz = (p.vz + (-p.z * 0.12)) * 0.8;
            p.z += p.vz;
        }

        if (shockwave) {
            shockwave.r += 9.5;
            if (shockwave.r > 220) shockwave = null;
        }

        pointer.vx *= 0.8;
        pointer.vy *= 0.8;
    }

    // 0. ORIGINAL: Exact original logo with smooth liquid dispersion
    function drawNormal(ctx) {
        ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.fillStyle = `rgb(${p.r}, ${p.g}, ${p.b})`;
            const s = p.size * 1.12;
            ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
        }
    }

    // 1. LIQUID GLASS: Real glass panes with smooth cursor light source + frost condensation fog
    function drawLiquidGlass(ctx) {
        ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

        // Subtle refractive glass background grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        for (let g = 32; g < LOGICAL_SIZE; g += 32) {
            ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, LOGICAL_SIZE); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(LOGICAL_SIZE, g); ctx.stroke();
        }

        const lx = pointer.sx;
        const ly = pointer.sy;

        // Ambient light glow behind glass
        const bgLight = ctx.createRadialGradient(lx, ly, 4, lx, ly, 150);
        bgLight.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
        bgLight.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = bgLight;
        ctx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const s = p.size * 1.1;
            const dLight = Math.hypot(p.x - lx, p.y - ly);
            const lightFactor = Math.max(0, 1 - dLight / 130);

            if (p.isDark) {
                // Glass bevel frame
                const edgeAlpha = 0.25 + lightFactor * 0.45;
                ctx.fillStyle = `rgba(30, 34, 42, ${0.55 + lightFactor * 0.2})`;
                ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
                if (p.isEdge) {
                    ctx.fillStyle = `rgba(255, 255, 255, ${edgeAlpha * 0.45})`;
                    ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s * 0.5, s * 0.5);
                }
                continue;
            }

            // Translucent tinted glass body
            const baseAlpha = (p.isWhite ? 0.34 : 0.44) + lightFactor * 0.28;
            ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${baseAlpha.toFixed(3)})`;
            ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);

            // Specular highlight from cursor light source
            if (lightFactor > 0.15) {
                const spec = Math.pow(lightFactor, 2) * (p.isEdge ? 0.55 : 0.26);
                ctx.fillStyle = `rgba(255, 255, 255, ${spec.toFixed(3)})`;
                ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
            }

            // Frost / condensation fog where cursor passed
            if (p.fog > 0.03) {
                ctx.fillStyle = `rgba(235, 245, 255, ${(p.fog * 0.42).toFixed(3)})`;
                ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
            }
        }
    }

    // 2. PAPER SKETCH: Clean continuous ink outline + soft graphite fill + interactive construction lines
    function drawSketch(ctx) {
        ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

        // Drafting paper grid
        ctx.strokeStyle = 'rgba(24, 24, 27, 0.065)';
        ctx.lineWidth = 1;
        for (let g = 24; g < LOGICAL_SIZE; g += 24) {
            ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, LOGICAL_SIZE); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(LOGICAL_SIZE, g); ctx.stroke();
        }

        // Architectural construction cross-guides (subtle)
        ctx.strokeStyle = 'rgba(24, 24, 27, 0.1)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(LOGICAL_SIZE * 0.5, 18); ctx.lineTo(LOGICAL_SIZE * 0.5, LOGICAL_SIZE - 18);
        ctx.moveTo(18, LOGICAL_SIZE * 0.5); ctx.lineTo(LOGICAL_SIZE - 18, LOGICAL_SIZE * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Pass 1: Soft watercolor/graphite tint inside non-edge cells
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (p.isDark || p.isEdge) continue;
            const s = p.size * 1.05;
            const dCursor = pointer.active ? Math.hypot(p.hx - pointer.x, p.hy - pointer.y) : 999;
            const hoverBoost = dCursor < 68 ? (1 - dCursor / 68) * 0.25 : 0;
            ctx.fillStyle = p.isWhite
                ? `rgba(210, 204, 192, ${(0.22 + hoverBoost).toFixed(3)})`
                : `rgba(${p.r}, ${p.g}, ${p.b}, ${(0.24 + hoverBoost).toFixed(3)})`;
            ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
        }

        // Pass 2: Clean continuous ink outline around edges & dark seams
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (!p.isEdge && !p.isDark) continue;
            const dCursor = pointer.active ? Math.hypot(p.hx - pointer.x, p.hy - pointer.y) : 999;
            const near = dCursor < 68;
            const s = p.size * (p.isEdge ? 0.9 : 0.78);

            ctx.fillStyle = near ? 'rgba(12, 12, 14, 0.96)' : 'rgba(24, 24, 28, 0.86)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, s * 0.48, 0, Math.PI * 2);
            ctx.fill();

            // Subtle double-line drafting stroke when cursor passes over
            if (near && p.isEdge && i % 4 === 0) {
                ctx.strokeStyle = 'rgba(24, 24, 28, 0.32)';
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(p.x - 5, p.y - 5);
                ctx.lineTo(p.x + 5, p.y + 5);
                ctx.stroke();
            }
        }
    }

    // 3. BLUEPRINT: 3D Z-elevation of pixels toward viewer with isometric offset & drop shadows
    function drawBlueprint(ctx) {
        ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

        ctx.strokeStyle = 'rgba(0, 153, 223, 0.14)';
        ctx.lineWidth = 1;
        for (let g = 20; g < LOGICAL_SIZE; g += 20) {
            ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, LOGICAL_SIZE); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(LOGICAL_SIZE, g); ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(0, 153, 223, 0.28)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(LOGICAL_SIZE * 0.5, 0); ctx.lineTo(LOGICAL_SIZE * 0.5, LOGICAL_SIZE);
        ctx.moveTo(0, LOGICAL_SIZE * 0.5); ctx.lineTo(LOGICAL_SIZE, LOGICAL_SIZE * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw flat/low particles first, then elevated ones so 3D overlap is accurate
        const sorted = [...particles].sort((a, b) => a.z - b.z);
        let peak = null;

        for (let i = 0; i < sorted.length; i++) {
            const p = sorted[i];
            if (!peak || p.z > peak.z) peak = p;

            const z = p.z;
            const scale = 1 + z * 0.018;
            const s = p.size * 0.84 * scale;
            // 3D perspective lift toward viewer (shifts slightly up-left relative to center)
            const liftX = p.hx + ((p.hx - LOGICAL_SIZE * 0.5) * z * 0.008) - z * 0.22;
            const liftY = p.hy + ((p.hy - LOGICAL_SIZE * 0.5) * z * 0.008) - z * 0.55;

            // Ground shadow & vertical extrusion pillar when elevated
            if (z > 1.2) {
                ctx.fillStyle = 'rgba(0, 10, 22, 0.55)';
                ctx.fillRect(p.hx - s * 0.45, p.hy - s * 0.45, s * 0.9, s * 0.9);

                ctx.strokeStyle = 'rgba(0, 153, 223, 0.35)';
                ctx.lineWidth = 0.7;
                ctx.beginPath();
                ctx.moveTo(p.hx, p.hy);
                ctx.lineTo(liftX, liftY);
                ctx.stroke();
            }

            if (p.isEdge) {
                ctx.strokeStyle = z > 3 ? '#ffffff' : 'rgba(255, 255, 255, 0.82)';
                ctx.lineWidth = z > 3 ? 1.25 : 0.95;
                ctx.strokeRect(liftX - s * 0.5, liftY - s * 0.5, s, s);
            } else if (!p.isDark) {
                const alpha = 0.32 + Math.min(0.65, z * 0.03);
                ctx.fillStyle = `rgba(0, 153, 223, ${alpha.toFixed(3)})`;
                ctx.fillRect(liftX - s * 0.42, liftY - s * 0.42, s * 0.84, s * 0.84);
            }
        }

        // CAD elevation callout on peak hovered pixel
        if (peak && peak.z > 4) {
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 9px "JetBrains Mono", monospace';
            ctx.fillText(`Z +${Math.round(peak.z)}px`, Math.min(LOGICAL_SIZE - 54, peak.hx + 10), Math.max(16, peak.hy - peak.z - 6));
        }
    }

    // 4. ASCII: Strict uniform monospace grid; characters scramble cleanly in place
    function drawAscii(ctx) {
        ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < asciiCells.length; i++) {
            const c = asciiCells[i];
            if (c.hot > 0.15) {
                ctx.fillStyle = c.isDark ? '#ffffff' : `rgb(${c.r}, ${c.g}, ${c.b})`;
            } else {
                ctx.fillStyle = c.isDark ? 'rgba(115, 115, 125, 0.65)' : `rgba(${c.r}, ${c.g}, ${c.b}, 0.92)`;
            }
            ctx.fillText(c.glyph, c.hx, c.hy);
        }
    }

    // 5. PIXEL MOSAIC: 3D beveled tiles that elevate and rotate on scatter
    function drawMosaic(ctx) {
        ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const s = p.size * (0.74 + Math.min(0.35, p.z * 0.04));
            ctx.save();
            ctx.translate(p.x, p.y - p.z * 0.4);
            if (Math.abs(p.rot) > 0.005) ctx.rotate(p.rot);
            ctx.fillStyle = p.isDark ? '#1a1a1f' : `rgb(${p.r}, ${p.g}, ${p.b})`;
            ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
            if (!p.isDark) {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
                ctx.lineWidth = 0.6;
                ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
            }
            ctx.restore();
        }
    }

    function syncModeUI() {
        const mode = MODES[modeIndex];
        const panel = document.getElementById('logo-panel');
        const label = document.getElementById('logo-mode-label');
        if (panel) panel.setAttribute('data-logo-mode', mode.id);
        if (label) label.textContent = mode.label;

        document.querySelectorAll('#mode-dots .mode-dot').forEach((dot, idx) => {
            dot.classList.toggle('active', idx === modeIndex);
        });
    }

    function triggerShockwave(cx = LOGICAL_SIZE * 0.5, cy = LOGICAL_SIZE * 0.5) {
        shockwave = { x: cx, y: cy, r: 8 };
    }

    function setMode(idx, originX, originY) {
        modeIndex = ((idx % MODES.length) + MODES.length) % MODES.length;
        syncModeUI();
        triggerShockwave(originX, originY);
    }

    function cycleMode(originX, originY) {
        setMode(modeIndex + 1, originX, originY);
    }

    function initInteractiveLogo() {
        const canvas = document.getElementById('logo-canvas');
        const stage = document.getElementById('logo-stage');
        if (!canvas || !stage) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = LOGICAL_SIZE * dpr;
        canvas.height = LOGICAL_SIZE * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        const img = new Image();
        img.src = 'lg1.png';
        img.onload = () => {
            buildParticles(img);
            syncModeUI();
        };

        const updatePointerPos = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            const nx = ((clientX - rect.left) / rect.width) * LOGICAL_SIZE;
            const ny = ((clientY - rect.top) / rect.height) * LOGICAL_SIZE;
            if (pointer.active) {
                pointer.vx = Math.max(-18, Math.min(18, nx - pointer.x));
                pointer.vy = Math.max(-18, Math.min(18, ny - pointer.y));
            }
            pointer.x = nx;
            pointer.y = ny;
            pointer.active = true;
        };

        stage.addEventListener('pointermove', (e) => updatePointerPos(e.clientX, e.clientY));
        stage.addEventListener('pointerenter', (e) => updatePointerPos(e.clientX, e.clientY));
        stage.addEventListener('pointerleave', () => {
            pointer.active = false;
            pointer.x = -9999;
            pointer.y = -9999;
        });

        stage.addEventListener('click', (e) => {
            const rect = canvas.getBoundingClientRect();
            const ox = ((e.clientX - rect.left) / rect.width) * LOGICAL_SIZE;
            const oy = ((e.clientY - rect.top) / rect.height) * LOGICAL_SIZE;
            cycleMode(ox, oy);
        });

        stage.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                cycleMode();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setMode(modeIndex + 1);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setMode(modeIndex - 1);
            }
        });

        document.querySelectorAll('#mode-dots .mode-dot').forEach((dot, idx) => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                setMode(idx);
            });
        });

        const loop = (time) => {
            if (ready) {
                const modeId = MODES[modeIndex].id;
                updatePhysics(modeId, time);
                if (modeId === 'normal') drawNormal(ctx);
                else if (modeId === 'liquid-glass') drawLiquidGlass(ctx);
                else if (modeId === 'sketch') drawSketch(ctx);
                else if (modeId === 'blueprint') drawBlueprint(ctx);
                else if (modeId === 'ascii') drawAscii(ctx);
                else if (modeId === 'mosaic') drawMosaic(ctx);

                if (shockwave) {
                    ctx.strokeStyle = modeId === 'sketch' ? 'rgba(20,20,20,0.22)' : 'rgba(255,255,255,0.25)';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.arc(shockwave.x, shockwave.y, shockwave.r, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);

        window.iebLogoFx = {
            cycleMode,
            setMode,
            getMode: () => MODES[modeIndex]
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initInteractiveLogo);
    } else {
        initInteractiveLogo();
    }
})();

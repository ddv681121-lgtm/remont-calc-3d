// Procedural texture generation via Canvas API.
// Lightweight, no external assets, gives realistic look for materials.
import * as THREE from 'three';

const cache = new Map();

function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

// HSL helper for colour variation
function lerpColor(c1, c2, t) {
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r},${g},${b})`;
}

function hexToRgb(hex) {
    return [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
}

// === Wood plank pattern (laminate, parquet, engineered) ===
function woodTexture(baseColor) {
    const c = canvas(1024, 1024);
    const ctx = c.getContext('2d');
    const base = hexToRgb(baseColor);
    const dark = base.map(v => Math.max(0, v - 35));
    const light = base.map(v => Math.min(255, v + 18));

    // 6 planks horizontally
    const plankW = c.width / 6;
    const plankH = c.height / 3;
    for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
            const x = i * plankW;
            const y = j * plankH + (i % 2 ? plankH / 2 : 0);
            const tone = 0.85 + Math.random() * 0.3;
            const r = Math.min(255, base[0] * tone);
            const g = Math.min(255, base[1] * tone);
            const b = Math.min(255, base[2] * tone);
            ctx.fillStyle = `rgb(${r|0},${g|0},${b|0})`;
            ctx.fillRect(x, y, plankW, plankH);

            // wood grain stripes
            ctx.strokeStyle = `rgba(${dark[0]},${dark[1]},${dark[2]},0.18)`;
            ctx.lineWidth = 1;
            for (let k = 0; k < 18; k++) {
                ctx.beginPath();
                const sy = y + Math.random() * plankH;
                ctx.moveTo(x, sy);
                ctx.bezierCurveTo(
                    x + plankW * 0.3, sy + (Math.random() - 0.5) * 4,
                    x + plankW * 0.6, sy + (Math.random() - 0.5) * 4,
                    x + plankW, sy + (Math.random() - 0.5) * 6
                );
                ctx.stroke();
            }
            // plank edges
            ctx.strokeStyle = `rgba(0,0,0,0.4)`;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x, y, plankW, plankH);
        }
    }
    // global noise overlay
    const img = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * 12;
        img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
        img.data[i+1] = Math.max(0, Math.min(255, img.data[i+1] + n));
        img.data[i+2] = Math.max(0, Math.min(255, img.data[i+2] + n));
    }
    ctx.putImageData(img, 0, 0);

    return c;
}

// === Tile / porcelain pattern ===
function tileTexture(baseColor) {
    const c = canvas(1024, 1024);
    const ctx = c.getContext('2d');
    const base = hexToRgb(baseColor);
    const grout = base.map(v => Math.max(0, v - 50));

    ctx.fillStyle = `rgb(${grout.join(',')})`;
    ctx.fillRect(0, 0, c.width, c.height);

    const tilesPerSide = 4;
    const ts = c.width / tilesPerSide;
    const gap = 4;
    for (let i = 0; i < tilesPerSide; i++) {
        for (let j = 0; j < tilesPerSide; j++) {
            const tone = 0.92 + Math.random() * 0.16;
            const r = Math.min(255, base[0] * tone);
            const g = Math.min(255, base[1] * tone);
            const b = Math.min(255, base[2] * tone);
            ctx.fillStyle = `rgb(${r|0},${g|0},${b|0})`;
            ctx.fillRect(i * ts + gap, j * ts + gap, ts - gap*2, ts - gap*2);

            // subtle veining/streaks
            ctx.strokeStyle = `rgba(${grout[0]},${grout[1]},${grout[2]},0.18)`;
            ctx.lineWidth = 0.7;
            for (let k = 0; k < 5; k++) {
                ctx.beginPath();
                const sx = i * ts + gap + Math.random() * (ts - gap*2);
                const sy = j * ts + gap;
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + (Math.random() - 0.5) * ts * 0.5, sy + ts - gap*2);
                ctx.stroke();
            }
        }
    }
    return c;
}

// === Marble veined pattern ===
function marbleTexture(baseColor) {
    const c = canvas(1024, 1024);
    const ctx = c.getContext('2d');
    const base = hexToRgb(baseColor);

    // base wash
    ctx.fillStyle = `rgb(${base.join(',')})`;
    ctx.fillRect(0, 0, c.width, c.height);

    // soft cloudy gradient
    for (let k = 0; k < 8; k++) {
        const grd = ctx.createRadialGradient(
            Math.random() * c.width, Math.random() * c.height, 50,
            Math.random() * c.width, Math.random() * c.height, 400
        );
        grd.addColorStop(0, `rgba(255,255,255,0.15)`);
        grd.addColorStop(1, `rgba(255,255,255,0)`);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, c.width, c.height);
    }

    // veins
    ctx.strokeStyle = `rgba(0,0,0,0.45)`;
    ctx.lineWidth = 1.6;
    for (let v = 0; v < 12; v++) {
        ctx.beginPath();
        let x = Math.random() * c.width;
        let y = Math.random() * c.height;
        ctx.moveTo(x, y);
        const seg = 30 + Math.random() * 30;
        for (let s = 0; s < seg; s++) {
            x += (Math.random() - 0.5) * 60;
            y += (Math.random() - 0.5) * 60;
            ctx.lineTo(x, y);
        }
        ctx.lineWidth = 0.5 + Math.random() * 1.5;
        ctx.stroke();
    }
    return c;
}

// === Plaster / paint subtle texture ===
function plasterTexture(baseColor, intensity = 0.04) {
    const c = canvas(512, 512);
    const ctx = c.getContext('2d');
    const base = hexToRgb(baseColor);
    ctx.fillStyle = `rgb(${base.join(',')})`;
    ctx.fillRect(0, 0, c.width, c.height);

    const img = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * 255 * intensity;
        img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
        img.data[i+1] = Math.max(0, Math.min(255, img.data[i+1] + n));
        img.data[i+2] = Math.max(0, Math.min(255, img.data[i+2] + n));
    }
    ctx.putImageData(img, 0, 0);
    return c;
}

// === Wallpaper subtle pattern ===
function wallpaperTexture(baseColor) {
    const c = canvas(512, 512);
    const ctx = c.getContext('2d');
    const base = hexToRgb(baseColor);
    ctx.fillStyle = `rgb(${base.join(',')})`;
    ctx.fillRect(0, 0, c.width, c.height);

    // vertical subtle stripes
    ctx.fillStyle = `rgba(0,0,0,0.04)`;
    for (let x = 0; x < c.width; x += 6) {
        ctx.fillRect(x, 0, 1, c.height);
    }
    // small dots pattern
    ctx.fillStyle = `rgba(0,0,0,0.06)`;
    for (let i = 0; i < 200; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * c.width, Math.random() * c.height, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
    return c;
}

// === Stone / decor plaster ===
function stoneTexture(baseColor) {
    const c = canvas(1024, 1024);
    const ctx = c.getContext('2d');
    const base = hexToRgb(baseColor);
    ctx.fillStyle = `rgb(${base.join(',')})`;
    ctx.fillRect(0, 0, c.width, c.height);

    // big patches
    for (let i = 0; i < 200; i++) {
        const x = Math.random() * c.width;
        const y = Math.random() * c.height;
        const r = 8 + Math.random() * 24;
        const tint = (Math.random() - 0.5) * 30;
        ctx.fillStyle = `rgba(${Math.max(0,base[0]+tint)|0},${Math.max(0,base[1]+tint)|0},${Math.max(0,base[2]+tint)|0},0.45)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    // cracks
    ctx.strokeStyle = `rgba(0,0,0,0.18)`;
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        let x = Math.random() * c.width;
        let y = Math.random() * c.height;
        ctx.moveTo(x, y);
        for (let s = 0; s < 8; s++) {
            x += (Math.random() - 0.5) * 40;
            y += (Math.random() - 0.5) * 40;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    return c;
}

// === MAIN: get texture by pattern type ===
export function getTexture(pattern, color, repeat = [1, 1]) {
    const key = `${pattern}-${color}`;
    if (cache.has(key)) {
        const tex = cache.get(key).clone();
        tex.repeat.set(repeat[0], repeat[1]);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        return tex;
    }

    let canvas2;
    switch (pattern) {
        case 'wood':       canvas2 = woodTexture(color);    break;
        case 'tile':       canvas2 = tileTexture(color);    break;
        case 'marble':     canvas2 = marbleTexture(color);  break;
        case 'plaster':    canvas2 = plasterTexture(color); break;
        case 'wallpaper':  canvas2 = wallpaperTexture(color); break;
        case 'stone':      canvas2 = stoneTexture(color);   break;
        default:           canvas2 = plasterTexture(color); break;
    }

    const tex = new THREE.CanvasTexture(canvas2);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.repeat.set(repeat[0], repeat[1]);
    cache.set(key, tex);
    return tex.clone();
}

// === Sky gradient for window ===
export function makeSkyTexture() {
    const c = canvas(512, 512);
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 0, c.height);
    grd.addColorStop(0,   '#7aa6d2');  // upper sky
    grd.addColorStop(0.6, '#bfd6e8');  // horizon
    grd.addColorStop(0.7, '#e8d4ad');  // warm haze
    grd.addColorStop(1,   '#9ba8b8');  // ground/buildings hint
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, c.width, c.height);

    // soft cloud blobs
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 20; i++) {
        const x = Math.random() * c.width;
        const y = Math.random() * c.height * 0.55;
        const r = 30 + Math.random() * 40;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    // distant building silhouettes
    ctx.fillStyle = 'rgba(80,90,110,0.45)';
    for (let i = 0; i < 12; i++) {
        const w = 30 + Math.random() * 60;
        const h = 50 + Math.random() * 120;
        const x = (i / 12) * c.width + Math.random() * 20;
        ctx.fillRect(x, c.height - h, w, h);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

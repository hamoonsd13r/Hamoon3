// v06 classroom · every texture is drawn on a canvas (no image files): chalkboard with real math, wood, floor tiles,
// painted walls, posters, a bulletin board, a world map, the sky + trees outside the windows, the clock face, book spines.
import * as THREE from "three";

const rnd = (() => {
  let s = 12345;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
})();
export const R = rnd;

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

const noise = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, light = false) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = light ? `rgba(255,255,255,${a * R()})` : `rgba(0,0,0,${a * R()})`;
    g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
  }
};

export const chalkboard = () =>
  canvasTex(2048, 1024, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, "#24493a");
    grd.addColorStop(1, "#1c3c30");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    // old eraser smudges
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(220,235,225,${0.025 + R() * 0.04})`;
      g.beginPath();
      g.ellipse(R() * w, R() * h, 80 + R() * 220, 30 + R() * 70, R() * 3, 0, Math.PI * 2);
      g.fill();
    }
    noise(g, w, h, 9000, 0.12, true);
    const chalk = (s: string, x: number, y: number, size: number, col = "rgba(245,248,240,0.92)") => {
      g.font = `600 ${size}px "Comic Sans MS", "Chalkboard", "Segoe Print", sans-serif`;
      g.fillStyle = col;
      g.shadowColor = "rgba(255,255,255,0.35)";
      g.shadowBlur = 3;
      g.fillText(s, x, y);
      g.shadowBlur = 0;
    };
    chalk("x² − 5x + 6 = 0", 110, 200, 96);
    chalk("(x − 2)(x − 3) = 0", 110, 330, 86);
    chalk("x = 2   or   x = 3", 110, 460, 86, "rgba(255,236,150,0.95)");
    chalk("Δ = b² − 4ac", 1150, 210, 92, "rgba(170,220,255,0.95)");
    chalk("x = (−b ± √Δ) / 2a", 1100, 350, 80);
    // a parabola with axes
    g.strokeStyle = "rgba(245,248,240,0.85)";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(1200, 860);
    g.lineTo(1900, 860);
    g.moveTo(1550, 980);
    g.lineTo(1550, 470);
    g.stroke();
    g.strokeStyle = "rgba(255,170,170,0.9)";
    g.lineWidth = 7;
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = -2.2 + (i / 60) * 4.4;
      const px = 1550 + x * 140, py = 860 - (1.6 - x * x * 0.75) * 170 + 120;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
    chalk("1404/09/12", 1640, 90, 54, "rgba(245,248,240,0.75)");
    // a little doodle a student left
    g.strokeStyle = "rgba(245,248,240,0.6)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(260, 800, 50, 0, Math.PI * 2);
    g.moveTo(240, 790);
    g.arc(240, 790, 4, 0, Math.PI * 2);
    g.moveTo(280, 790);
    g.arc(280, 790, 4, 0, Math.PI * 2);
    g.moveTo(232, 820);
    g.quadraticCurveTo(260, 845, 288, 820);
    g.stroke();
  });

export const wood = (base = "#b07a45", dark = "#7d5230", lines = 70) =>
  canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      g.strokeStyle = `rgba(${parseInt(dark.slice(1, 3), 16)},${parseInt(dark.slice(3, 5), 16)},${parseInt(dark.slice(5, 7), 16)},${0.12 + R() * 0.25})`;
      g.lineWidth = 1 + R() * 3;
      g.beginPath();
      const y0 = R() * h;
      g.moveTo(0, y0);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.02 + i) * 6 + (R() - 0.5) * 3);
      g.stroke();
    }
    noise(g, w, h, 3000, 0.08);
  });

export const floorTiles = () =>
  canvasTex(1024, 1024, (g, w, h) => {
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = 215 + Math.floor(R() * 18);
        const warm = (i + j) % 2 ? 6 : 0;
        g.fillStyle = `rgb(${v + warm},${v + warm - 4},${v - 10})`;
        g.fillRect(i * s, j * s, s, s);
        for (let k = 0; k < 40; k++) {
          g.fillStyle = `rgba(120,110,95,${R() * 0.12})`;
          g.fillRect(i * s + R() * s, j * s + R() * s, 2 + R() * 5, 2 + R() * 5);
        }
      }
    g.strokeStyle = "rgba(140,130,115,0.6)";
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.moveTo(i * s, 0);
      g.lineTo(i * s, h);
      g.moveTo(0, i * s);
      g.lineTo(w, i * s);
      g.stroke();
    }
  }, [6, 6]);

export const wallPaint = (top: string, bottom: string) =>
  canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = top;
    g.fillRect(0, 0, w, h * 0.62);
    g.fillStyle = bottom;
    g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.fillRect(0, h * 0.62 - 6, w, 8);
    noise(g, w, h, 5000, 0.05);
  }, [4, 1]);

export const poster = (kind: "map" | "planets" | "rules" | "math") =>
  canvasTex(512, 700, (g, w, h) => {
    g.fillStyle = "#fbf6e8";
    g.fillRect(0, 0, w, h);
    if (kind === "map") {
      g.fillStyle = "#8fc9e8";
      g.fillRect(20, 20, w - 40, h - 40);
      g.fillStyle = "#7fb86a";
      const blobs = [[140, 200, 90, 70], [180, 330, 50, 110], [300, 180, 110, 60], [320, 330, 70, 100], [420, 240, 60, 50], [430, 470, 50, 40], [250, 520, 120, 40]];
      for (const [x, y, a, b] of blobs) {
        g.beginPath();
        g.ellipse(x, y, a, b, R(), 0, Math.PI * 2);
        g.fill();
      }
    } else if (kind === "planets") {
      g.fillStyle = "#101633";
      g.fillRect(20, 20, w - 40, h - 40);
      for (let i = 0; i < 80; i++) {
        g.fillStyle = `rgba(255,255,255,${R()})`;
        g.fillRect(20 + R() * (w - 40), 20 + R() * (h - 40), 2, 2);
      }
      const cols = ["#ffcc33", "#b5a48c", "#e8b86d", "#4f8fe0", "#d9643a", "#e0c08f", "#e5d29c", "#8fd3e0", "#4062d8"];
      cols.forEach((c, i) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(80 + (i % 3) * 170, 110 + Math.floor(i / 3) * 190, i === 0 ? 60 : 22 + (i % 4) * 9, 0, Math.PI * 2);
        g.fill();
      });
    } else if (kind === "math") {
      g.fillStyle = "#f7d34d";
      g.fillRect(0, 0, w, 140);
      g.fillStyle = "#333";
      g.font = "bold 92px Arial";
      g.fillText("π = 3.14", 60, 105);
      g.font = "bold 70px Arial";
      ["a² + b² = c²", "E = mc²", "∑ n", "√2 ≈ 1.41"].forEach((s, i) => g.fillText(s, 50, 260 + i * 110));
    } else {
      g.fillStyle = "#e85d75";
      g.fillRect(0, 0, w, 120);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = ["#4f8fe0", "#7fb86a", "#f2a33a"][i % 3];
        g.beginPath();
        g.arc(70, 200 + i * 80, 18, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#bbb";
        g.fillRect(110, 190 + i * 80, 300 - R() * 90, 20);
      }
    }
    g.strokeStyle = "#d9cfb6";
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
  });

export const corkBoard = () =>
  canvasTex(1024, 640, (g, w, h) => {
    g.fillStyle = "#c79a62";
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 20000, 0.25);
    const cols = ["#fff7a8", "#ffd1dc", "#c8f0ff", "#d8ffc8", "#ffffff", "#ffe0b0"];
    for (let i = 0; i < 14; i++) {
      const x = 40 + R() * (w - 220), y = 30 + R() * (h - 200), pw = 120 + R() * 90, ph = 110 + R() * 90;
      g.save();
      g.translate(x + pw / 2, y + ph / 2);
      g.rotate((R() - 0.5) * 0.25);
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.fillRect(-pw / 2 + 5, -ph / 2 + 6, pw, ph);
      g.fillStyle = cols[i % cols.length];
      g.fillRect(-pw / 2, -ph / 2, pw, ph);
      g.fillStyle = "rgba(60,60,80,0.45)";
      for (let k = 0; k < 4; k++) g.fillRect(-pw / 2 + 12, -ph / 2 + 22 + k * 20, pw - 30 - R() * 30, 6);
      g.fillStyle = ["#e04848", "#3a7be0", "#2fa05a"][i % 3];
      g.beginPath();
      g.arc(0, -ph / 2 + 8, 7, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.strokeStyle = "#7a5530";
    g.lineWidth = 26;
    g.strokeRect(0, 0, w, h);
  });

export const skyOutside = () =>
  canvasTex(1024, 768, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#5aa8ef");
    grd.addColorStop(0.65, "#bfe3ff");
    grd.addColorStop(1, "#e8f6ff");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = "rgba(255,255,255,0.9)";
      const cx = R() * w, cy = 60 + R() * 220;
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.arc(cx + k * 34 - 80, cy + Math.sin(k) * 12, 30 + R() * 22, 0, Math.PI * 2);
        g.fill();
      }
    }
    // a far building and trees
    g.fillStyle = "#d7c8b0";
    g.fillRect(560, 400, 300, 300);
    g.fillStyle = "#9fb7cf";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(585 + i * 70, 430 + j * 80, 40, 50);
    for (let i = 0; i < 9; i++) {
      const x = R() * w, y = 470 + R() * 120, r = 70 + R() * 70;
      g.fillStyle = ["#4f9a4a", "#3f8a42", "#6bb05a"][i % 3];
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#6b4a2a";
      g.fillRect(x - 8, y + r * 0.6, 16, 160);
    }
    g.fillStyle = "#7cbf5e";
    g.fillRect(0, h - 90, w, 90);
  });

export const clockFace = () =>
  canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#fffdf6";
    g.beginPath();
    g.arc(c, c, c - 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#222";
    g.lineWidth = 22;
    g.stroke();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, r0 = i % 5 ? c - 40 : c - 70;
      g.lineWidth = i % 5 ? 4 : 10;
      g.beginPath();
      g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0);
      g.lineTo(c + Math.sin(a) * (c - 26), c - Math.cos(a) * (c - 26));
      g.stroke();
    }
  });

export const bookSpines = () =>
  canvasTex(1024, 256, (g, w, h) => {
    let x = 0;
    const cols = ["#c0392b", "#2e86c1", "#27ae60", "#f39c12", "#8e44ad", "#16a085", "#d35400", "#2c3e50", "#e8c39e"];
    while (x < w) {
      const bw = 26 + R() * 40, bh = h * (0.7 + R() * 0.3);
      g.fillStyle = cols[Math.floor(R() * cols.length)];
      g.fillRect(x, h - bh, bw - 3, bh);
      g.fillStyle = "rgba(255,255,255,0.5)";
      g.fillRect(x + 4, h - bh + 18, bw - 11, 5);
      g.fillRect(x + 4, h - 30, bw - 11, 5);
      x += bw;
    }
  });

export const notebook = (col: string) =>
  canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.fillRect(30, 40, w - 60, 70);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, 0, 18, h);
  });

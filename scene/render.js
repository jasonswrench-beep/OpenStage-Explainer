import { at } from "./clock.js";
const ink = "#12263b";
const mint = "#80f4bd";
const sun = "#ffc95b";
function path(c, shape, width, fill, stroke = ink) {
    const p = new Path2D(shape);
    if (fill) {
        c.fillStyle = fill;
        c.fill(p);
    }
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(p);
}
export function label(c, words, x, y, size, width, color = ink) {
    c.fillStyle = color;
    c.font = "700 " + size + "px Segoe UI, sans-serif";
    const scale = Math.min(1, width / Math.max(1, c.measureText(words).width));
    c.font = "700 " + size * scale + "px Segoe UI, sans-serif";
    c.fillText(words, x, y);
}
export function board(c) {
    c.setTransform(c.canvas.width / 960, 0, 0, c.canvas.height / 540, 0, 0);
    c.lineJoin = "round";
    c.lineCap = "round";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fffcf3";
    c.fillRect(0, 0, 960, 540);
    c.fillStyle = "#e6e4d8";
    for (let x = 8; x < 960; x += 24)
        for (let y = 8; y < 540; y += 24)
            c.fillRect(x, y, 2, 2);
}
export function caption(c, lines, example = false) {
    if (!lines.length)
        return;
    c.font = "600 30px Segoe UI, sans-serif";
    const width = Math.min(900, Math.max(...lines.map(t => c.measureText(t).width)) + 44);
    const h = lines.length * 37 + 18;
    c.fillStyle = example ? "#d3f7e7" : ink;
    c.beginPath();
    c.roundRect(480 - width / 2, 512 - h, width, h, 11);
    c.fill();
    c.fillStyle = example ? "#124436" : "white";
    lines.forEach((t, i) => c.fillText(t, 480, 512 - h + 27 + i * 37, width - 32));
}
export function sample(scene, title) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.setAttribute("d", scene.arrow.path);
    const length = svg.getTotalLength();
    const curve = new Path2D(scene.arrow.path);
    return (c, ms, cc) => {
        const { step, line, cue } = at(scene, ms);
        board(c);
        label(c, title, 480, 73, 55, 850);
        path(c, "M366 115 Q481 106 594 116", 9, undefined, "#38db91");
        c.save();
        if (step === 0)
            c.translate(0, -8);
        path(c, "M163 185h117q41 0 41 41v58q0 40-41 40h-76l-49 32 6-33q-39 0-39-39v-58q0-41 41-41z", 6, mint);
        path(c, "M174 247v14m18-30v46m19-61v77m20-56v35m19-48v61m19-41v21", 10);
        label(c, "Listen", 221, 390, 36, 265);
        c.restore();
        c.save();
        c.globalAlpha = step === 0 ? 0.45 : 1;
        path(c, "M680 185h117q41 0 41 41v58q0 39-39 39l6 33-49-32h-76q-41 0-41-40v-58q0-41 41-41z", 6, sun);
        path(c, "M694 235h89m-89 23h89m-89 23h54", 9);
        label(c, "Repeat", 739, 390, 36, 265);
        c.restore();
        if (line > 0) {
            c.lineWidth = 8;
            c.strokeStyle = ink;
            c.setLineDash([length * line, length + 1]);
            c.stroke(curve);
            c.setLineDash([]);
        }
        if (line === 1)
            path(c, "M560 240l38 8-1-39", 8);
        if (ms >= scene.arrow.start && line < 1) {
            const { x, y } = svg.getPointAtLength(length * line);
            c.save();
            c.translate(x, y);
            path(c, "M0 0 L6 -22 L47 -63 Q56 -72 65 -63 Q72 -56 65 -47 L22 -6 Z", 3, "#ffc95b");
            path(c, "M0 0 L6 -22 L22 -6 Z", 2, "#fff0cd");
            path(c, "M46 -62 L62 -46", 4);
            c.beginPath();
            c.arc(0, 0, 4, 0, 2 * Math.PI);
            c.fillStyle = "#dc2258";
            c.fill();
            c.restore();
        }
        if (cc && cue >= 0)
            caption(c, [scene.captions[cue].text]);
        if (step >= 2)
            caption(c, [scene.example[step - 2]], true);
    };
}

export const changes = ["Cut", "Dissolve", "Wipe", "Slide", "Circle", "Board sweep"];
export const speeds = ["Quick", "Normal", "Gentle"];
export const accents = ["None", "Highlight", "Sparkle", "Pop"];
export function validEffects(v) {
    return (v.transition === undefined || changes.includes(v.transition)) &&
        (v.speed === undefined || speeds.includes(v.speed)) &&
        (v.emphasis === undefined || accents.includes(v.emphasis)) &&
        (v.reverse === undefined || typeof v.reverse === "boolean");
}
export function progress(c, t, still) {
    if (still || !c.transition || c.transition === "Cut")
        return 1;
    const duration = Math.min((c.ms || 2000) * .36, ({ Quick: 250, Normal: 450, Gentle: 700 })[c.speed || "Normal"]);
    const x = Math.min(1, Math.max(0, t / duration));
    return x * x * (3 - 2 * x);
}
// Only the outgoing picture moves. Keep the title bar, captions, and time rail fixed.
export function cover(c, old, card, f, h, film=false) {
    c.save();
    const y = film?0:70, bottom = film?h:h - (h > 1000 ? 185 : 135);
    c.beginPath();
    c.rect(0, y, 960, bottom - y);
    c.clip();
    if (card.reverse) {
        c.translate(960, 0);
        c.scale(-1, 1);
    }
    const x = f * 960;
    switch (card.transition) {
        case "Dissolve":
            c.globalAlpha *= 1 - f;
            break;
        case "Wipe":
            c.beginPath();
            c.rect(x, 0, 960 - x, h);
            c.clip();
            break;
        case "Slide":
            c.translate(x, 0);
            break;
        case "Circle":
            c.beginPath();
            c.rect(0, 0, 960, h);
            c.moveTo(480 + Math.hypot(480, (bottom - y) / 2) * f, (bottom + y) / 2);
            c.arc(480, (bottom + y) / 2, Math.hypot(480, (bottom - y) / 2) * f, 0, 2 * Math.PI);
            c.clip("evenodd");
            break;
        case "Board sweep": {
            // A staggered eraser pass. All bands are part of a single clip.
            c.beginPath();
            for (let i = 0; i < 9; i++) {
                const a = Math.max(0, Math.min(960, x * 1.18 - 21 * i));
                c.rect(a, y + (bottom - y) * i / 9, 960 - a, (bottom - y) / 9 + 1);
            }
            c.clip();
            break;
        }
    }
    if (card.reverse) {
        c.translate(960, 0);
        c.scale(-1, 1);
    }
    c.drawImage(old, 0, 0, 960, h);
    c.restore();
}
import {rangeFor} from "./intervals.js";
export function emphasis(c, card, t, x, y, w, h, dark, still) {
    if (still || !card.emphasis || card.emphasis === "None")
        return;
    const [start,end]=rangeFor(card,"fx");
    const f=(t-start)/(end-start);
    if (f <= 0 || f >= 1)
        return;
    const pulse = Math.sin(Math.PI * f);
    if (card.emphasis === "Pop") {
        const zoom = 1 + .055 * pulse;
        c.translate(x, y);
        c.scale(zoom, zoom);
        c.translate(-x, -y);
        return;
    }
    c.save();
    c.fillStyle = dark ? "#ffdb72" : "#f3b020";
    if (card.emphasis === "Highlight") {
        c.globalAlpha *= pulse * (dark ? .28 : .48);
        c.beginPath();
        c.roundRect(x - w / 2 - 5, y - h / 2 - 3, (w + 10) * Math.min(1, 3 * f), h + 6, 9);
        c.fill();
    }
    else {
        for (const side of [-1, 1]) {
            c.save();
            c.translate(x + side * (w * .5 + 21), y);
            for (const [dx, dy, k] of [[0, 0, 1], [side * 10, -17, .45], [side * 12, 13, .6]]) {
                c.save();
                c.translate(dx, dy);
                c.scale(k * pulse, k * pulse);
                c.fill(new Path2D("M0-15Q2-2 13 0Q2 2 0 15Q-2 2-13 0Q-2-2 0-15Z"));
                c.restore();
            }
            c.restore();
        }
    }
    c.restore();
}

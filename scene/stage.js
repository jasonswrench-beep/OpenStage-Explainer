import {isAnimated,sceneRig} from "./animated.js";
import {paintBeat} from './productionArt.js';
import { emphasis } from "./effects.js";
import { actor, set } from "./cast.js";
import { illustrate } from "./illustrate.js";
import { label } from "./render.js";
const ink = "#12263b", white = "#fffcf5", green = "#056554";
function rect(c, x, y, w, h, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
}
function disk(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
}
function fit(c, im, x, y, w, h, art, f, t, pen, beat, card) {
    if(beat&&!im){
        const width=Math.min(w,h*2),height=width/2;
        c.save();c.translate(x-width/2,y-height/2);
        paintBeat(c,beat,{width,height,clock:t,still:!t,words:card.text,marks:card.marks});
        c.restore();return {width,height};
    }
    const scale = Math.min(w / (im?.width || 300), h / (im?.height || 250));
    const width = (im?.width || 300) * scale, height = (im?.height || 250) * scale;
    c.save();
    c.translate(x - width / 2, y - height / 2);
    if (im) {
        c.beginPath();
        c.rect(0, 0, width * f, height);
        c.clip();
        c.drawImage(im, 0, 0, width, height);
    }
    else {
        c.scale(scale, scale);
        illustrate(c, art, f, t, pen);
    }
    c.restore();
    return { width, height };
}
import {drawSet,eligible,defaults} from './blocking.js';
import {visible} from "./intervals.js";
export function stage(c, card, d, height, fg, phase, t, energy, zoom, im, still, local=t, style) {
    const showAt=k=>visible(card,k,local);
    const tall = height > 1000, stack = height > 700, top = tall ? 266 : stack ? 186 : 150, bottom = height - (tall ? 230 : stack ? 180 : 158);
    const mid = (top + bottom) / 2, room = bottom - top;
    c.textAlign = "center";
    const font = tall ? 78 : stack ? 60 : 42;
    if(showAt("heading")&&!(card.background?.fullFrame&&eligible(d))){
    c.save();
    c.font = "700 " + font + "px Segoe UI, sans-serif";
    emphasis(c, card, t, 480, (top + 61) / 2, Math.min(850, c.measureText(card.heading).width), font, fg !== ink, still);
    label(c, card.heading, 480, (top + 61) / 2, font, 850, fg);
    c.restore();}

    if(card.background&&!card.blocking&&eligible(d)){
        card={...card,blocking:{...defaults(),showDesk:false,showArt:false}};
    }
    if(card.blocking&&eligible(d)){
        drawSet(c,card,d,height,local,t,energy,still,(x,y,w,h)=>fit(c,im,x,y,w,h,card.art,phase,t,card.pen,card.visualBeat,card),style);return;
    }
    c.save();
    c.translate(480, mid);
    c.scale(zoom, zoom);
    c.translate(-480, -mid);
    if (d.points.length) {
        const n = d.points.length, step = (tall ? room : 864) / n, w = tall ? 826 : step - 32, h = tall ? step - 36 : Math.min(room, stack ? 425 : 230);
        const colors = ["#bcecdf", "#ffe2aa", "#cecfff"];
        const timeline = d.layout === "Timeline";
        for (let j = 0; j < n; j++) {
            if(!showAt("item"+j))continue;
            const x = tall ? 480 : 48 + (j + .5) * step, y = tall ? top + (j + .5) * step : mid;
            const f = Math.min(1, Math.max(0, phase * 1.65 - j * .65 / (n - 1)));
            c.save();
            c.translate(x, y);
            c.globalAlpha *= .32 + .68 * f;
            rect(c, -w / 2, -h / 2, w, h, 23, colors[j]);
            const cx = tall ? -w * .26 : 0, cy = tall ? 0 : timeline ? -h * .025 : d.layout === "Cause and effect" ? -h * .14 : -h * .095;
            fit(c, j === 0 ? im : undefined, cx, cy, w * (tall ? .34 : .74), h * (timeline || d.layout === "Cause and effect" ? .58 : .69), d.symbols[j], f, t, card.pen);
            const badge = timeline ? "" : d.layout === "Recap" ? "✓" : d.layout === "Comparison" ? "AB"[j] : String(j + 1);
            if (!timeline) {
                const u = -w / 2 + 30, v = -h / 2 + 30;
                disk(c, u, v, 19, ink);
                label(c, badge, u, v, 23, 27, white);
            }
            else {
                const lane = tall ? -w / 2 + 29 : -h / 2 + 20;
                c.strokeStyle = green;
                c.lineWidth = 5;
                c.beginPath();
                if (tall) {
                    c.moveTo(lane, j ? -step / 2 : 0);
                    c.lineTo(lane, j === n - 1 ? 0 : step / 2);
                }
                else {
                    c.moveTo(j ? -step / 2 : 0, lane);
                    c.lineTo(j === n - 1 ? 0 : step / 2, lane);
                }
                c.stroke();
                disk(c, tall ? lane : 0, tall ? 0 : lane, 10, green);
            }
            const tx = tall ? 148 : 0, ty = tall ? 0 : h * .35;
            if (d.layout === "Cause and effect")
                label(c, j ? "EFFECT" : "CAUSE", tx, ty - (tall ? 60 : 26), tall ? 26 : 15, 130, green);
            const text = d.points[j], available = tall ? 440 : w - 26;
            const size = tall ? 46 : stack ? 35 : 28;
            c.font = "700 " + size + "px Segoe UI, sans-serif";
            const cut = text.split(" ").slice(0, -1).reduce((m, _, i) => {
                const k = text.split(" ").slice(0, i + 1).join(" ").length;
                return Math.abs(k - text.length / 2) < Math.abs(m - text.length / 2) ? k : m;
            }, 0);
            if (cut && c.measureText(text).width > available * 1.32 && d.layout !== "Cause and effect") {
                const s = tall ? size : stack ? 31 : 22;
                label(c, text.slice(0, cut), tx, ty - s * .5, s, available, ink);
                label(c, text.slice(cut + 1), tx, ty + s * .5, s, available, ink);
            }
            else
                label(c, text, tx, ty, size, available, ink);
            c.restore();
        }
        if (!timeline && d.layout !== "Recap")
            for (let j = 1; j < n; j++) {
                if(!showAt("item"+j)||!showAt("item"+(j-1)))continue;
                c.save();
                c.translate(tall ? 480 : 48 + j * step, tall ? top + j * step : mid);
                disk(c, 0, 0, 23, green);
                label(c, d.layout === "Comparison" ? "vs" : tall ? "↓" : "→", 0, -2, 30, 32, white);
                c.restore();
            }
    }
    else if (d.layout === "Annotated screenshot") {
        if(!showAt("art")){c.restore();return}
        const w = stack ? 820 : 690, h = Math.min(room, 820);
        rect(c, 480 - w / 2, mid - h / 2, w, h, 18, "#bcecdf");
        const size = fit(c, im, 480, mid, w - 32, h - 20, im ? card.art : "Computer", 1, t, card.pen);
        const dx = ((card.pinX ?? 64) / 100 - .5) * size.width, dy = ((card.pinY ?? 46) / 100 - .5) * size.height;
        c.save();
        c.translate(480 + dx, mid + dy);
        c.globalAlpha *= phase;
        c.scale(dx < 0 ? 1 : -1, dy < 0 ? 1 : -1);
        const k = (stack ? 1.6 : 1) * (1 + .06 * Math.sin(t / 200));
        c.scale(k, k);
        for (const color of [white, "#ce3624"]) {
            c.lineWidth = color === white ? 10 : 5;
            c.strokeStyle = color;
            c.beginPath();
            c.arc(0, 0, 23, 0, Math.PI * 2);
            c.stroke();
            c.stroke(new Path2D("M64 64L25 25M25 44V25H44"));
        }
        c.restore();
    }
    else {
        const s = Math.min(room / 276, 2.05);
        c.save();
        c.translate(480 - (stack ? 0 : 125), mid);
        c.scale(s, s);
        c.translate(-200, -138);
        c.beginPath();
        c.roundRect(0, 0, 400, 276, 20);
        c.clip();
        if(showAt("room"))set(c, d.place, 1, style);
        const pair = d.layout === "Workplace dialogue", left = !pair || d.speaker === "Left";
        function show(person, x, mirror, speaks) {
            c.save();
            c.translate(x, 255 + 15 * (1 - phase));
            c.scale(mirror ? -1 : 1, 1);
            if (isAnimated(person)) { c.translate(0,-105); c.scale(.64,.64); }
            actor(c, person, speaks ? d.pose : "Listen", t, speaks ? energy : 0, mirror?card.guestLook:card.hostLook,{form:d.form,direction:mirror?card.guestGesture:card.hostGesture,rig:sceneRig(card,mirror?"guest":"host"),reversed:mirror,voiced:speaks&&!still},style);
            c.restore();
        }
        if(showAt("host"))show(d.host, pair ? 84 : 96, false, left);
        if (pair&&showAt("guest"))
            show(d.guest, 316, true, !left);
        if (stack&&showAt("art")) {
            const bx = pair ? 200 : 295, by = pair ? 61 : 124, bw = pair ? 98 : 169;
            rect(c, bx - bw / 2, by - bw * .43, bw, bw * .86, 13, white);
            fit(c, im, bx, by, bw * .88, bw * .73, card.art, phase, t, card.pen,card.visualBeat,card);
        }
        if (pair&&showAt(left?"host":"guest")) {
            const x = left ? 82 : 318;
            rect(c, x - 35, 11, 70, 32, 16, white);
            c.fillStyle = white;
            c.fill(new Path2D("M" + (x - 8) + " 41l8 10 8-10Z"));
            for (let j = -1; j <= 1; j++)
                disk(c, x + j * 14, 27 + 2 * Math.sin(t / 150 + j), 4, green);
        }
        c.restore();
        if (!stack&&showAt("art")) {
            c.fillStyle = "#bcecdf";
            c.fill(new Path2D("M572 " + (mid - 25) + "l-36 25 36 25Z"));
            rect(c, 569, top, 258, room, 20, "#bcecdf");
            fit(c, im, 698, mid, 234, 203, card.art, phase, t, card.pen,card.visualBeat,card);
        }
    }
    c.restore();
}

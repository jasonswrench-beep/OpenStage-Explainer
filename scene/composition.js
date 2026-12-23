import {fullFrame,sceneTitle} from './frame.js';
import {paintBeat} from './productionArt.js';
import {audioAlignment} from './production.js';
import {paintMarks} from './marks.js';
import {speechAt,turnAt} from './speech.js';
import {visible} from "./intervals.js";
import { progress, cover, emphasis } from "./effects.js";
import { stage } from "./stage.js";
import { design, mouth } from "./design.js";
import { illustrate } from "./illustrate.js";
import {label} from "./render.js";
import {paintCaption} from "./captionAccess.js";
import {paintReflection,reflectionAt} from "./lessonPacing.js";
import { timing } from "./lesson.js";
import {mediaData,propPicture} from './media.js';
import {brand} from './brand.js';
import {paintOverlay} from './overlays.js';
import {paintMotion} from './motionClips.js';
const ink = "#10283d";
export const pictures = new Map();
export async function pictureReady(data) {
    if (pictures.has(data))
        return;
    if (data.length > 550000 || !data.startsWith("data:image/png;base64,iVBORw0KGgo"))
        throw Error("Use a valid PNG picture.");
    const head = atob(data.slice(22, 54));
    const dim = (offset) => Array.from(head.slice(offset, offset + 4)).reduce((n, c) => n * 256 + c.charCodeAt(0), 0);
    if (dim(16) > 480 || dim(20) > 480)
        throw Error("Picture is too large.");
    const image = new Image();
    image.src = data;
    await image.decode();
    pictures.set(data, image);
}
// Fit complete words to the available width. Use the same measurements in the
// desktop preview and video export, including the square and portrait layouts.
export function wrapTitle(text, measure, width) {
    const words = text.trim().split(/\s+/);
    const lines = [];
    let row = "";
    for (const word of words) {
        const next = row ? row + " " + word : word;
        if (row && measure(next) > width) {
            lines.push(row);
            row = word;
        }
        else
            row = next;
    }
    lines.push(row);
    for (let k = lines.length - 1; k > 0; k--) {
        const a = lines[k - 1].split(" ");
        while (a.length > 1) {
            const next = a[a.length - 1] + " " + lines[k];
            if (measure(next) > width || measure(next) >= measure(lines[k - 1]))
                break;
            lines[k] = next;
            a.pop();
            lines[k - 1] = a.join(" ");
        }
    }
    return lines;
}
export function story(p, poster = () => false, clips) {
    const times = timing(p), designs = p.cards.map(design);
    const propImage=id=>propPicture(p.media?.find(item=>item.id===id),pictures);
    const dark = p.style !== "Paper", chalk = p.style === "Chalk", theme=brand(p),fg = dark ? "#fff9ed" : theme.ink;
    const hues = [theme.primary,theme.accent,"#9ccaff","#ffae94"];
    const cache = new Map();
    let previous, last = -1;
    const paint = (c, ms, show) => {
        const i = Math.max(0, times.findLastIndex(t => Math.round(ms) >= Math.round(t)));
        const card = p.cards[i];
        if (!card)
            return;
        const t = Math.max(0, ms - times[i]), still = p.motion === "still" || (t < 1 && poster());
        const height = 960 * c.canvas.height / c.canvas.width, stack = height > 700, tall = height > 1000;
        const accent = hues[i % 4], green = dark ? accent : theme.primary;
        const right = !stack && (["Presenter", "Speech", "Listen"].includes(card.art) ? false : i % 2 === 1);
        const x = stack ? 480 : right ? 718 : 239, y = tall ? 525 : stack ? 285 : 241;
        const scale = tall ? 2.65 : stack ? 1.48 : 1.23;
        c.save();
        c.setTransform(c.canvas.width / 960, 0, 0, c.canvas.width / 960, 0, 0);
        c.lineCap = "round";
        c.lineJoin = "round";
        c.textBaseline = "middle";
        const film=fullFrame(card,designs[i]);
        c.fillStyle = chalk ? "#123f39" : dark ? "#102037" : theme.paper;
        c.fillRect(0, 0, 960, height);
        if(!film){
        c.save();
        c.globalAlpha = dark ? .14 : .19;
        c.fillStyle = dark ? "#bedcd2" : "#99aa98";
        for (let a = 16; a < 960; a += 29)
            for (let b = 19; b < height; b += 29)
                c.fillRect(a, b, 2, 2);
        c.restore();
        c.fillStyle = green;
        c.beginPath();
        c.roundRect(51, 35, 12, 27, 5);
        c.fill();
        c.textAlign = "left";
        label(c, p.title, 78, 47, stack ? 29 : 23, 540, fg);
        c.textAlign = "right";
        const logo=p.brand?.logoId&&p.media?.find(x=>x.id===p.brand.logoId)?.data;
        if(logo&&pictures.has(logo)){
            const im=pictures.get(logo),s=Math.min(30/im.width,30/im.height);
            c.drawImage(im,625-im.width*s/2,48-im.height*s/2,im.width*s,im.height*s);
        }
        if (p.brand?.name)
            label(c, p.brand.name, 780, 48, 15, 170, fg);
        label(c, (i + 1) + " / " + p.cards.length, 905, 48, 22, 116, fg);
        }
        c.save();
        if (!still && p.fade && !card.transition)
            c.globalAlpha = Math.min(1, t / 180);
        const duration = card.ms || 2200;
        const shift = Math.max(0, Math.min(duration - 300, (card.marks?.[card.anchor || 0] || 0) + (card.shift || 0) + (card.layer === "words" ? 330 : 0)));
        const phase = still ? 1 : Math.min(1, Math.max(0, (t - shift) / Math.min(1450, (duration - shift) * .65)));
        const zoom = p.motion === "zoom" && !still ? 1 + .052 * Math.min(t / duration, 1) : 1;
        const image=mediaData(p,card),im = image ? pictures.get(image) : undefined;
        if (card.visualBeat&&!im&&designs[i].layout==='Classic') {
            const artY=tall?360:stack?245:153,artWidth=tall?850:864,artHeight=tall?560:stack?394:242;
            if(visible(card,'heading',t)){
                c.textAlign='center';label(c,card.heading,480,tall?248:stack?176:116,tall?63:stack?48:39,860,fg);
            }
            if(visible(card,'art',t)){
                c.save();c.translate((960-artWidth)/2,artY);
                paintBeat(c,card.visualBeat,{width:artWidth,height:artHeight,clock:t,still,
                    words:card.text,marks:audioAlignment(card)??card.marks});
                c.restore()
            }
        }else if (designs[i].layout !== "Classic") {
            const active=turnAt(card,designs[i],t);
            const voice=speechAt(card,clips?.get(card.take||''),t,still||active==='Off');
            const frame={...designs[i],speaker:active==='Off'?designs[i].speaker:active,form:voice.form,propImage};
            stage(c,card,frame,height,fg,phase,still?0:t,voice.level,zoom,im,still,t,p.characterStyle);
        }
        else {
            if(visible(card,"art",t)){
            c.save();
            c.translate(x, y);
            c.scale(scale * zoom, scale * zoom);
            c.fillStyle = accent;
            c.save();
            c.globalAlpha *= dark ? .84 : .43;
            c.beginPath();
            c.ellipse(0, 0, 146, 111, i % 2 ? .32 : -.32, 0, 2 * Math.PI);
            c.fill();
            c.restore();
            c.fillStyle = dark ? "#ffffff40" : "#16385c1c";
            c.beginPath();
            c.ellipse(0, 102, 114, 8, 0, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = green;
            c.lineWidth = 3.5;
            c.stroke(new Path2D("M-139 -81h20M-129 -91v20M126 78h13M132 72v13"));
            if (im) {
                const f = Math.min(298 / im.width, 228 / im.height), w = im.width * f, h = im.height * f;
                c.beginPath();
                c.rect(-w / 2, -h / 2, w * phase, h);
                c.clip();
                c.drawImage(im, -w / 2, -h / 2, w, h);
            }
            else {
                c.translate(-150, -125);
                illustrate(c, card.art, phase, still ? 0 : Math.min(t, card.speechMs || duration), card.pen);
            }
            c.restore();
            }
            if(visible(card,"heading",t)){
            c.textAlign = stack ? "center" : "left";
            const left = stack ? 480 : right ? 58 : 452, center = tall ? 1105 : stack ? 627 : 235;
            const width = stack ? 842 : 447;
            let layout = cache.get(i);
            if (!layout || layout.width !== width) {
                let size = tall ? 94 : stack ? 76 : 63, lines;
                do {
                    c.font = "700 " + size + "px Segoe UI, sans-serif";
                    lines = wrapTitle(card.heading, s => c.measureText(s).width, width);
                    if (lines.length * size * 1.12 <= (tall ? 394 : stack ? 245 : 232) && lines.every(l => c.measureText(l).width <= width))
                        break;
                    size -= 2;
                } while (size > 22);
                layout = { size, lines, width };
                cache.set(i, layout);
            }
            const { size, lines } = layout, gap = size * 1.12;
            c.save();
            c.font = "700 " + size + "px Segoe UI, sans-serif";
            const span = Math.min(width, Math.max(...lines.map(line => c.measureText(line).width)));
            emphasis(c, card, t, stack ? 480 : left + span / 2, center, span, lines.length * gap, dark, still);
            lines.forEach((s, j) => {
                const f = still ? 1 : Math.max(0, Math.min(1, (t - j * 95 - (card.layer === "picture" ? 145 : 0)) / 230));
                c.save();
                c.globalAlpha *= .43 + .57 * f;
                label(c, s, left, center + gap * (j - (lines.length - 1) / 2) + 11 * (1 - f), size, width, fg);
                c.restore();
            });
            c.restore();
            c.translate(stack ? 389 : left, center + lines.length * gap / 2 + 20);
            c.scale(.35 + .65 * phase, 1);
            c.strokeStyle = dark ? accent : "#14b989";
            c.lineWidth = 9;
            c.stroke(new Path2D("M2 0Q82 -9 177 -3"));
            }
        }
        c.restore();
        if(film)sceneTitle(c,p,card,designs[i],height,t,still,reflectionAt(card,t));
        paintMotion(c,p,card,height,t,still);
        paintMarks(c,card,height,t,still||poster());
        paintOverlay(c,card,height,t,still||poster(),theme);
        const f = progress(card, t, still);
        if (f < 1) {
            if (!previous)
                previous = document.createElement("canvas");
            if (last !== i || previous.width !== c.canvas.width || previous.height !== c.canvas.height) {
                previous.width = c.canvas.width;
                previous.height = c.canvas.height;
                const old = previous.getContext("2d");
                if (i > 0)
                    paint(old, times[i] - 1, false);
                else {
                    old.fillStyle = chalk ? "#123f39" : dark ? "#102037" : theme.paper;
                    old.fillRect(0, 0, previous.width, previous.height);
                }
                last = i;
            }
            cover(c, previous, card, f, height,film||(i>0&&fullFrame(p.cards[i-1],designs[i-1])));
        }
        const prompt = reflectionAt(card, t);
        if (prompt&&!film) paintReflection(c, prompt, height);
        c.textAlign = "center";
        c.translate(0, height - 540);
        if (!film && !prompt && card.credit && im && !(card.blocking&&!card.blocking.showArt&&["Workplace dialogue","Definition"].includes(designs[i].layout)) && visible(card, designs[i].points.length?"item0":"art",t))
            label(c, card.credit, 480, 401, 16, 720, fg);
        const stamp = Math.round(ms);
        const cue = p.captions.find(s => stamp >= s.start && stamp < s.end);
        if (show && cue) {
            c.save();
            c.translate(0, 540 - height);
            paintCaption(c, cue.text.split("\n"), height, p.captionDisplay,film);
            c.restore();
        }
        if(film){c.restore();return}
        c.fillStyle = dark ? "#ffffff33" : "#172d421c";
        c.fillRect(0, 533, 960, 7);
        c.fillStyle = green;
        c.fillRect(0, 533, 960 * (i + 1) / p.cards.length, 7);
        c.restore();
    };
    return paint;
}

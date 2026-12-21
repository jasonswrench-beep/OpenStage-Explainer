import { validEffects } from "./effects.js";
import { icons, picture } from "./lesson.js";
import {kitRooms} from './kitRooms.js';
import { libraryCast } from "./characterCatalog.js";
export const templates = ["Automatic", "Definition", "Comparison", "Process", "Cause and effect", "Timeline", "Annotated screenshot", "Workplace dialogue", "Recap", "Classic"];
export const rooms = ["Classroom", "Office", "Library", "Laboratory", "Garden", "Studio", "Clinic", "Workshop", "Museum", "Cafe", "City park", "Auditorium", "Seminar room", "Training room", "Demonstration lab", ...kitRooms, "Campus classroom"];
export const people = Object.keys(libraryCast);
export const poses = ["Explain", "Point", "Listen", "Think"];
export function validDesign(v) {
    return validEffects(v) && (v.layout === undefined || templates.includes(v.layout)) &&
        (v.host === undefined || people.includes(v.host)) && (v.guest === undefined || people.includes(v.guest)) &&
        (v.place === undefined || rooms.includes(v.place)) && (v.pose === undefined || poses.includes(v.pose)) &&
        (v.points === undefined || Array.isArray(v.points) && v.points.length <= 3 && v.points.every(t => typeof t === "string" && t.length <= 38)) &&
        (v.symbols === undefined || Array.isArray(v.symbols) && v.symbols.length <= 3 && v.symbols.every(s => s === "" || icons.includes(s))) &&
        [v.pinX, v.pinY].every(x => x === undefined || Number.isFinite(x) && x >= 0 && x <= 100) &&
        [undefined, "Left", "Right"].includes(v.speaker) && [undefined, "Pencil", "Marker"].includes(v.pen);
}
export function countFor(layout) {
    return layout === "Comparison" || layout === "Cause and effect" ? 2 :
        layout === "Timeline" || layout === "Process" || layout === "Recap" ? 3 : 0;
}
const trim = (s) => s.trim().replace(/^[,;: ]+|[.,;:!? ]+$/gu, "");
function phrases(line, mode) {
    const cleaned = trim(line);
    if (mode === "Comparison")
        return cleaned.replace(/^compare +/i, "").split(/ +(?:versus|vs\.?|compared (?:with|to)|whereas|but|and) +/i);
    if (mode === "Cause and effect")
        return cleaned.split(/ +(?:causes?|leads? to|results? in|so that|so) +/i);
    return cleaned.replace(/^(?:in summary|to recap|remember|three steps|first|recap)[:, ]+/i, "")
        .split(/[,;]\s*(?:(?:and|then|finally)\s+)?|\s+(?:and|then)\s+/i);
}
export function labelsFor(c, mode) {
    const n = countFor(mode);
    if (!n)
        return [];
    const parts = phrases(c.text, mode).map(trim);
    const defaults = mode === "Comparison" ? ["Option A", "Option B"] : mode === "Cause and effect" ? ["Cause", "Effect"] :
        mode === "Timeline" ? ["Before", "During", "After"] : mode === "Recap" ? ["First idea", "Second idea", "Third idea"] : ["First", "Next", "Last"];
    const words = parts.length === n && parts.every(s => s.length > 0 && s.length <= 38) ? parts : defaults;
    return words.map((s, i) => c.points?.[i]?.trim() || s.charAt(0).toUpperCase() + s.slice(1));
}
export function layoutFor(c) {
    if (c.layout !== "Automatic")
        return c.layout || "Classic";
    if (c.image || c.visual)
        return "Classic";
    const line = c.text;
    if (!/\b(no|not|never|unless|if|avoid|without)\b|n['’]t\b/i.test(line)) {
        const types = [
            [/\b(versus|vs\.?|compared (with|to))\s/i, "Comparison"],
            [/\b(causes?|leads? to|results? in)\s/i, "Cause and effect"],
            [/^(?:in summary|to recap|remember|recap)[:, ]/i, "Recap"],
            [/^(?:three steps|first:)\s*|,\s*then\b/i, "Process"],
            [/^\d{4}\b.*\b\d{4}\b.*\b\d{4}\b/, "Timeline"]
        ];
        for (const [re, mode] of types) {
            if (!re.test(line))
                continue;
            const items = phrases(line, mode);
            if (items.length === countFor(mode) && items.every(s => trim(s).length > 0 && trim(s).length <= 30))
                return mode;
        }
    }
    else
        return "Classic";
    if (["Conversation", "Feedback", "Team", "Listen"].includes(c.art))
        return "Workplace dialogue";
    if (["Presenter", "Speech"].includes(c.art) || /\b(is defined as|refers to|means)\b/i.test(line))
        return "Definition";
    return "Classic";
}
export function design(c, index) {
    const layout = layoutFor(c), points = labelsFor(c, layout);
    const place = c.place || (layout === "Workplace dialogue" ? "Office" : /experiment|chemical|atom/i.test(c.text) ? "Laboratory" : /plant|water|garden/i.test(c.text) ? "Garden" : "Classroom");
    const host = c.host || people[0], guest = c.guest || (host === people[1] ? people[2] : people[1]);
    const speaker = c.speaker || (c.art === "Listen" || c.voiceId === "avatar:am_michael" ? "Right" : "Left");
    const pose = c.pose || (c.text.endsWith("?") ? "Think" : c.art === "Listen" ? "Listen" : index % 2 ? "Point" : "Explain");
    const symbols = points.map((point, i) => c.symbols?.[i] || (i === 0 && c.art !== "Text" ? c.art : picture(point)));
    return { layout, place, host, guest, speaker, pose, points, symbols };
}
// A short RMS window from the actual take drives the opening of the speaker's mouth.
export function mouth(pcm, ms, rate) {
    if (!pcm || ms < 0)
        return 0;
    const center = Math.round(ms * rate / 1000), half = Math.floor(rate * .025);
    if (center >= pcm.length)
        return 0;
    let power = 0, count = 0;
    for (let i = Math.max(0, center - half); i < Math.min(center + half, pcm.length); i += 5) {
        power += pcm[i] * pcm[i];
        count++;
    }
    return Math.max(0, Math.min(1, (Math.sqrt(power / Math.max(count, 1)) - .006) * 13));
}

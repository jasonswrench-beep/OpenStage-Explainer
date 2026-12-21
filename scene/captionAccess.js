import {timing} from './lesson.js';
import {transcript} from './dialogue.js';

export const captionDefaults = {position: 'bottom', size: 'standard', palette: 'dark'};

export function validCaptionDisplay(display) {
    return display === undefined || !!display && ['bottom', 'top'].includes(display.position) &&
        ['standard', 'large'].includes(display.size) && ['dark', 'light', 'yellow'].includes(display.palette);
}

const palettes = {
    dark: ['#102539', '#ffffff'],
    light: ['#ffffff', '#102539'],
    yellow: ['#171717', '#ffed8a']
};

export function captionBand(height, lineCount, preferences = captionDefaults) {
    const textSize = preferences.size === 'large' ? 38 : 30;
    const gap = textSize + 7;
    const boxHeight = lineCount * gap + 18;
    const y = preferences.position === 'top' ? 78 : height - (height > 1000 ? 58 : 28) - boxHeight;
    return {textSize, gap, boxHeight, y};
}

export function paintCaption(ctx, lines, height, preferences = captionDefaults, film=false) {
    if (!lines.length) return;
    const {textSize, gap, boxHeight, y} = captionBand(height, lines.length, preferences);
    const [background, foreground] = palettes[preferences.palette] ?? palettes.dark;
    ctx.save();
    if(film&&height<700&&preferences.size!=='large'){ctx.translate(480,preferences.position==='top'?20:height-10);ctx.scale(.8,.8);ctx.translate(-480,preferences.position==='top'?-78:-height+12)}
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 ' + textSize + 'px Segoe UI, sans-serif';
    const width = Math.min(900, Math.max(...lines.map(line => ctx.measureText(line).width)) + 44);
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(480 - width / 2, y, width, boxHeight, 11);
    ctx.fill();
    ctx.fillStyle = foreground;
    lines.forEach((line, i) => ctx.fillText(line, 480, y + 9 + gap * (i + .5), width - 32));
    ctx.restore();
}

export function cueTime(ms, separator = '.') {
    const stamp = Math.max(0, Math.round(ms));
    const pad = (value, count = 2) => String(value).padStart(count, '0');
    return [
        pad(Math.floor(stamp / 3_600_000)),
        pad(Math.floor(stamp / 60_000) % 60),
        pad(Math.floor(stamp / 1000) % 60)
    ].join(':') + separator + pad(stamp % 1000, 3);
}

export function srt(cues) {
    return cues.map((cue, i) => [
        String(i + 1),
        cueTime(cue.start, ',') + ' --> ' + cueTime(cue.end, ','),
        cue.text.replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n')
    ].join('\n')).join('\n\n') + (cues.length ? '\n' : '');
}

export function sceneDescription(project, card) {
    const media = card.mediaId && project.media?.find(item => item.id === card.mediaId);
    return card.visualDescription?.trim() || media?.description?.trim() || '';
}

export function accessibleTranscript(project) {
    const descriptions = project.cards.map(card => sceneDescription(project, card));
    if (!descriptions.some(Boolean) && !project.cards.some(card => card.chapter || card.reflection && card.hold > 0))
        return transcript(project.cards);
    const starts = timing(project);
    return project.cards.map((card, index) => {
        const visual = descriptions[index];
        const words = transcript([card], index).trim();
        const reflection = card.reflection && card.hold > 0 ?
            '[' + cueTime(starts[index] + (card.ms ?? 0)) + '] Reflection: ' + card.reflection : '';
        if (!visual && !words && !reflection && !card.chapter) return '';
        return ['[' + cueTime(starts[index]) + ']', card.chapter && 'Chapter: ' + card.chapter,
            visual && 'Visual: ' + visual, words, reflection].filter(Boolean).join('\n');
    }).filter(Boolean).join('\n\n');
}

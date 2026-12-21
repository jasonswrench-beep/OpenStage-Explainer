import {timing} from './lesson.js';
import {cueTime} from './captionAccess.js';

export const reflectionHolds = [5000, 8000, 12000];

export function validPacing(card) {
    return (card.chapter === undefined || typeof card.chapter === 'string' && card.chapter.trim().length > 0 && card.chapter.length <= 64) &&
        (card.reflection === undefined || typeof card.reflection === 'string' && card.reflection.trim().length > 0 && card.reflection.length <= 140);
}

export function lessonChapters(project) {
    const starts = timing(project);
    return project.cards.flatMap((card, i) =>
        card.chapter ? [{scene: i, start: Math.round(starts[i]), title: card.chapter}] : []);
}

export function chapterText(project) {
    const chapters = lessonChapters(project);
    if (!chapters.length) return undefined;
    if (chapters[0].start > 0) chapters.unshift({scene: 0, start: 0, title: 'Start'});
    return chapters.map(chapter => cueTime(chapter.start).slice(0, -4) + ' ' + chapter.title.replace(/\s+/g, ' ')).join('\n') + '\n';
}

export function reflectionAt(card, ms) {
    return card.reflection && card.hold > 0 && ms >= (card.ms ?? 0) &&
        ms < (card.ms ?? 0) + card.hold ? card.reflection : undefined;
}

export function paintReflection(ctx, prompt, height) {
    const x = 75, width = 810;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 45px "Segoe UI", sans-serif';
    const lines = [''];
    for (const word of prompt.split(/\s+/)) {
        const together = (lines.at(-1) + ' ' + word).trim();
        if (ctx.measureText(together).width <= 710 || !lines.at(-1)) lines[lines.length - 1] = together;
        else lines.push(word);
    }
    const boxHeight = 113 + lines.length * 53;
    const y = (height - boxHeight) * .49;
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = '#08735c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, boxHeight, 20);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 24px "Segoe UI", sans-serif';
    ctx.fillStyle = '#075943';
    ctx.fillText('Pause and reflect', 480, y + 40, 700);
    ctx.font = '700 45px "Segoe UI", sans-serif';
    ctx.fillStyle = '#10283d';
    lines.forEach((line, i) => ctx.fillText(line, 480, y + 87 + 53 * i, 710));
    ctx.restore();
}

import {timing} from './lesson.js';
import {transcript} from './dialogue.js';
import {captionDefaults, cueTime, sceneDescription} from './captionAccess.js';
import {chapterText, lessonChapters} from './lessonPacing.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[ch]);
const clock = ms => {
    const stamp = cueTime(ms).slice(0, 8);
    return stamp.startsWith("00:") ? stamp.slice(3) : stamp;
};
const styles = `
body{font-family:system-ui,sans-serif;line-height:1.55;color:#102539;background:#f6faf9;margin:0}
main{max-width:72rem;margin:auto;padding:clamp(16px,4vw,36px)}
h1,h2,h3{line-height:1.2}
a,button{color:#075943}
button,input{font:inherit}
button{border:1px solid #7ca49a;background:#effaf6;border-radius:6px;padding:.35em .6em;cursor:pointer}
:focus-visible{outline:3px solid #056c50;outline-offset:3px}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th,td{padding:.55em .7em;border:1px solid #bed2cc;overflow-wrap:anywhere;text-align:left;vertical-align:top}
thead th{background:#e2f3ed}th:first-child{width:17%}
video{display:block;width:100%;max-height:72vh;background:#102539;border-radius:.45rem}
.playerOptions{display:flex;flex-wrap:wrap;align-items:center;gap:1rem;margin:1rem 0}
.lessonNav{display:flex;flex-wrap:wrap;gap:.45rem;margin:0;padding:0;list-style:none}
.transcript section{border-top:1px solid #bed2cc;padding:.75rem 0}
.muted{color:#355261}
@media print{body{background:white}main{padding:0}tr{break-inside:avoid}thead{display:table-header-group}button{border:0;padding:0}}
`;

function html(title, content) {
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + escape(title) + '</title><style>' + styles + '</style></head><body><main>' + content + '</main></body></html>\n';
}

export function lessonRows(project) {
    const starts = timing(project);
    return project.cards.map((card, index) => ({
        scene: index + 1,
        start: Math.round(starts[index]),
        end: Math.round(starts[index] + (card.ms ?? 0) + (card.hold ?? 0)),
        promptAt: Math.round(starts[index] + (card.ms ?? 0)),
        chapter: card.chapter ?? '',
        title: card.heading || 'Scene ' + (index + 1),
        description: sceneDescription(project, card),
        narration: transcript([card], index),
        prompt: card.hold > 0 ? card.reflection ?? '' : ''
    }));
}

export function teachingStoryboard(project) {
    const title = project.title || 'Untitled lesson';
    const table = lessonRows(project).map(row =>
        '<tr><th scope="row">' + clock(row.start) + '–' + clock(row.end) + '<br>Scene ' + row.scene +
        (row.chapter ? '<br>' + escape(row.chapter) : '') +
        '</th><td><strong>' + escape(row.title) + '</strong>' +
        (row.description ? '<p>' + escape(row.description) + '</p>' : '') +
        '</td><td>' + escape(row.narration) +
        (row.prompt ? '<p><strong>Reflection at ' + clock(row.promptAt) + '</strong><br>' + escape(row.prompt) + '</p>' : '') +
        '</td></tr>').join('\n');
    return html(title + ' · Teaching storyboard', '<h1>' + escape(title) +
        '</h1><h2>Teaching storyboard</h2><table><thead><tr><th scope="col">Time and scene</th>' +
        '<th scope="col">On screen</th><th scope="col">Narration and reflection</th></tr></thead><tbody>' + table + '</tbody></table>');
}

export function lessonPlayer(project, captionsPrinted) {
    const title = project.title || 'Untitled lesson';
    const rows = lessonRows(project);
    const chapters = lessonChapters(project);
    const jumps = (items, name) => items.length ?
        '<nav aria-label="' + name + '"><h2>' + name + '</h2><ul class="lessonNav">' +
        items.map(item => '<li><button type="button" data-time="' + item.start + '">' + clock(item.start) +
            ' · ' + escape(item.title) + '</button></li>').join('') + '</ul></nav>' : '';
    const prompts = rows.filter(row => row.prompt).map(row => ({start: row.promptAt, title: row.prompt}));
    const reading = rows.map(row => '<section><h3>' + clock(row.start) + ' · ' + escape(row.chapter || row.title) + '</h3>' +
        (row.description ? '<p><strong>Visual</strong> ' + escape(row.description) + '</p>' : '') +
        (row.narration ? '<p>' + escape(row.narration) + '</p>' : '') +
        (row.prompt ? '<p><strong>Reflection</strong> ' + escape(row.prompt) + '</p>' : '') + '</section>').join('');
    const data = JSON.stringify({cues: project.captions, position: (project.captionDisplay ?? captionDefaults).position,
        print: captionsPrinted}).replaceAll('<', '\\u003c');
    const player = `
<script id="lessonCues" type="application/json">${data}</script>
<script>
const video = document.getElementById('lessonVideo');
let pendingTime;
for (const button of document.querySelectorAll('[data-time]')) {
    button.addEventListener('click', () => {
        const time = Number(button.dataset.time) / 1000;
        if (video.readyState > 0) video.currentTime = time;
        else pendingTime = time;
        video.focus();
    });
}
video.addEventListener('loadedmetadata', () => {
    if (pendingTime !== undefined) {
        video.currentTime = Math.min(video.duration, pendingTime);
        pendingTime = undefined;
    }
});
let chosenUrl;
document.getElementById('videoFile').addEventListener('change', event => {
    const file = event.target.files[0];
    if (!file) return;
    if (chosenUrl) URL.revokeObjectURL(chosenUrl);
    chosenUrl = URL.createObjectURL(file);
    video.src = chosenUrl;
});
const data = JSON.parse(document.getElementById('lessonCues').textContent);
if (data.cues.length && typeof VTTCue === 'function') {
    const track = video.addTextTrack('captions', 'Lesson captions');
    track.mode = data.print ? 'hidden' : 'showing';
    for (const item of data.cues) {
        const text = item.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        const cue = new VTTCue(item.start / 1000, item.end / 1000, text);
        if (data.position === 'top') cue.line = 1;
        track.addCue(cue);
    }
    const control = document.getElementById('closedCaptions');
    control.checked = track.mode === 'showing';
    control.parentElement.hidden = false;
    control.addEventListener('change', () => { track.mode = control.checked ? 'showing' : 'hidden'; });
}
</script>`;
    return html(title, '<h1>' + escape(title) + '</h1>' +
        '<video controls preload="metadata" id="lessonVideo" src="OPENSTAGE_VIDEO_FILE" aria-label="Lesson video"></video>' +
        '<div class="playerOptions"><label hidden><input type="checkbox" id="closedCaptions"> Closed captions</label>' +
        '<label>Find video file <input type="file" id="videoFile" accept="video/mp4,.mp4"></label></div>' +
        '<p class="muted">Keep this page beside its MP4. Use Find video file if you move or rename the video.</p>' +
        jumps(chapters, 'Chapters') + jumps(prompts, 'Reflection prompts') +
        '<div class="transcript"><h2>Transcript</h2>' + reading + '</div>' + player);
}

export function teachingExports(project, options) {
    return {
        chapters: chapterText(project),
        storyboard: options.storyboard ? teachingStoryboard(project) : undefined,
        player: options.player ? lessonPlayer(project, options.burn) : undefined
    };
}

export function attachPlayerVideo(markup, fileName) {
    return markup.replace('src="OPENSTAGE_VIDEO_FILE"', 'src="./' + encodeURIComponent(fileName) + '"');
}

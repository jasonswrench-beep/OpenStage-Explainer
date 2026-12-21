import {maxMs} from "./duration.js";
import {rangeFor, span, visible} from './intervals.js';

export const clipPositions = ['Left', 'Center', 'Right'];
export const clipSizes = ['Small', 'Medium', 'Large'];
const frameRate = 12;
const maxFrames = 96;
const maxPixels = 16_000_000;
const maxCharacters = 1_400_000;
const atlases = new Map();

function dimensions(clip) {
    const columns = Math.min(clip.frames, Math.floor(1920 / clip.width));
    return {
        columns,
        width: columns * clip.width,
        height: Math.ceil(clip.frames / columns) * clip.height
    };
}

function validClip(clip) {
    return clip && typeof clip.id === 'string' && /^[a-f0-9]{16}$/.test(clip.id) &&
        typeof clip.name === 'string' && clip.name.trim().length > 0 && clip.name.length <= 48 &&
        Number.isInteger(clip.frames) && clip.frames >= 1 && clip.frames <= maxFrames &&
        [clip.width, clip.height].every(n => Number.isInteger(n) && n >= 1 && n <= 320) &&
        typeof clip.data === 'string' && clip.data.length <= maxCharacters &&
        /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/.test(clip.data);
}

export function validMotionLibrary(project) {
    const clips = project.motionClips ?? [];
    if (!Array.isArray(clips) || clips.length > 4 || !clips.every(validClip)) return false;
    if (new Set(clips.map(clip => clip.id)).size !== clips.length) return false;
    let pixels = 0;
    let characters = 0;
    for (const clip of clips) {
        const atlas = dimensions(clip);
        pixels += atlas.width * atlas.height;
        characters += clip.data.length;
    }
    return pixels <= maxPixels && characters <= maxCharacters &&
        project.cards.every(card => !card.motionClip || clips.some(clip => clip.id === card.motionClip.id));
}

export function validMotionPlacement(placement) {
    return placement === undefined || !!placement &&
        typeof placement.id === 'string' && /^[a-f0-9]{16}$/.test(placement.id) &&
        clipPositions.includes(placement.position) && clipSizes.includes(placement.size) &&
        typeof placement.loop === 'boolean' && Number.isInteger(placement.offset) &&
        placement.offset >= 0 && placement.offset <= maxMs;
}

export function clipLength(clip) {
    return Math.round(clip.frames * 1000 / frameRate);
}

export async function loadMotion(project) {
    const loaded = new Map();
    for (const clip of project.motionClips ?? []) {
        let image = atlases.get(clip.data);
        if (!image) {
            image = new Image();
            image.src = clip.data;
            await image.decode();
        }
        const atlas = dimensions(clip);
        if (image.width !== atlas.width || image.height !== atlas.height) {
            throw Error('An animation clip has invalid frame dimensions.');
        }
        loaded.set(clip.data, image);
    }
    atlases.clear();
    for (const [data, image] of loaded) atlases.set(data, image);
}

function videoEvent(video, event, signal, start) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(Error('The video took too long to decode. Try a smaller clip.')), 6000);
        const ready = () => finish();
        const failed = () => finish(Error('This video could not be decoded. Try an H.264 MP4 or VP8/VP9 WebM.'));
        const cancelled = () => finish(signal.reason);
        function finish(error) {
            clearTimeout(timer);
            video.removeEventListener(event, ready);
            video.removeEventListener('error', failed);
            signal.removeEventListener('abort', cancelled);
            if (error) reject(error);
            else resolve();
        }
        video.addEventListener(event, ready, {once: true});
        video.addEventListener('error', failed, {once: true});
        signal.addEventListener('abort', cancelled, {once: true});
        if (signal.aborted) cancelled();
        else {
            try { start(); }
            catch (error) { finish(error); }
        }
    });
}

export async function importMotion(file, signal, progress = () => {}) {
    if (!/\.(mp4|webm)$/i.test(file.name) || !file.size || file.size > 32_000_000) {
        throw Error('Choose an MP4 or WebM video under 32 MB.');
    }
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    const mime = /\.mp4$/i.test(file.name) ? 'video/mp4' : 'video/webm';
    const url = URL.createObjectURL(file.slice(0, file.size, mime));
    try {
        await videoEvent(video, 'loadeddata', signal, () => { video.src = url; });
        if (!(video.duration > 0 && video.duration <= 8.05)) throw Error('Export a clip of 8 seconds or less.');
        if (!video.videoWidth || !video.videoHeight || Math.max(video.videoWidth, video.videoHeight) > 1920) {
            throw Error('Export a video no larger than 1920 pixels on either side.');
        }
        const scale = Math.min(1, 320 / Math.max(video.videoWidth, video.videoHeight));
        const clip = {
            id: crypto.randomUUID().replaceAll('-', '').slice(0, 16),
            name: file.name.replace(/\.[^.]+$/, '').trim().slice(0, 48) || 'Animation',
            frames: Math.min(maxFrames, Math.ceil(video.duration * frameRate)),
            width: Math.max(1, Math.round(video.videoWidth * scale)),
            height: Math.max(1, Math.round(video.videoHeight * scale)),
            data: ''
        };
        const atlas = dimensions(clip);
        const canvas = document.createElement('canvas');
        canvas.width = atlas.width;
        canvas.height = atlas.height;
        const ctx = canvas.getContext('2d');
        for (let i = 0; i < clip.frames; i++) {
            signal.throwIfAborted();
            if (i) await videoEvent(video, 'seeked', signal, () => { video.currentTime = i / frameRate; });
            ctx.drawImage(video, (i % atlas.columns) * clip.width, Math.floor(i / atlas.columns) * clip.height, clip.width, clip.height);
            if (i % 12 === 0) progress(Math.round(100 * (i + 1) / clip.frames));
        }
        for (const quality of [.82, .62, .42]) {
            clip.data = canvas.toDataURL('image/webp', quality);
            if (validClip(clip)) return clip;
        }
        throw Error('This animation is too detailed. Try exporting a shorter clip.');
    } finally {
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(url);
    }
}

export function animationFrame(clip, placement, elapsed) {
    const frame = Math.floor(Math.max(0, elapsed + placement.offset) * frameRate / 1000);
    return placement.loop ? frame % clip.frames : Math.min(frame, clip.frames - 1);
}

export function paintMotion(ctx, project, card, height, time, still) {
    const placement = card.motionClip;
    if (!placement || !visible(card, 'motionClip', time)) return;
    const clip = project.motionClips?.find(item => item.id === placement.id);
    if (!clip) return;
    const image = atlases.get(clip.data);
    if (!image) return;

    const [start] = rangeFor(card, 'motionClip');
    const frame = animationFrame(clip, placement, still ? 0 : time - start);
    const {columns} = dimensions(clip);
    const maxWidth = {Small: 240, Medium: 360, Large: 580}[placement.size];
    const scale = Math.min(maxWidth / clip.width, Math.min(360, height * .46) / clip.height);
    const width = clip.width * scale;
    const viewHeight = clip.height * scale;
    const x = {Left: 65, Center: (960 - width) / 2, Right: 895 - width}[placement.position];
    const centerY = height > 1000 ? 510 : height > 700 ? 384 : 269;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, centerY - viewHeight / 2, width, viewHeight, 12);
    ctx.clip();
    ctx.drawImage(image, frame % columns * clip.width, Math.floor(frame / columns) * clip.height,
        clip.width, clip.height, x, centerY - viewHeight / 2, width, viewHeight);
    ctx.restore();
}

export function splitMotion(source, part, cut, second) {
    if (!source.motionClip) return;
    delete part.motionClip;
    if (part.intervals) delete part.intervals.motionClip;
    const [start, end] = rangeFor(source, 'motionClip');
    const from = second ? cut : 0;
    const to = second ? span(source) : cut;
    if (start >= to || end <= from) return;

    part.motionClip = {...source.motionClip, offset: source.motionClip.offset + Math.max(0, from - start)};
    (part.intervals ??= {}).motionClip = [Math.max(0, start - from), end >= to ? null : end - from];
}

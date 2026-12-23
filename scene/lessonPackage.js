import {maxMs} from "./duration.js";
import {attachPlayerVideo} from './lessonResources.js';

export const sceneFile=n=>"Scene-"+String(n).padStart(4,"0")+".png";
export const lessonPackageFormat = 'openstage.lesson';

export function lessonManifest(info, editable) {
    return {
        format: lessonPackageFormat,
        version: 1,
        title: info.title,
        durationMs: info.durationMs,
        video: 'lesson.mp4',
        captions: {webvtt: 'captions.vtt', srt: 'captions.srt'},
        transcript: 'transcript.txt',
        player: 'lesson.html',
        ...(info.chapters ? {chapters: 'chapters.txt'} : {}),
        ...(info.storyboard ? {storyboard: 'storyboard.html'} : {}),
        ...(info.posterScene ? {poster:'Poster.png', posterScene:info.posterScene} : {}),
        ...(info.sceneImages?.length ? {sceneImages:info.sceneImages.map(sceneFile)} : {}),
        ...(info.credits ? {credits:'Credits.txt'} : {}),
        ...(editable ? {source: 'source.osexplain'} : {})
    };
}

export function packageText(info, editable) {
    if (typeof info.srt !== 'string' || typeof info.player !== 'string' ||
        !Number.isInteger(info.durationMs) || info.durationMs <= 0 || info.durationMs > maxMs) {
        throw Error('The lesson package is incomplete.');
    }
    return [
        ['openstage-lesson.json', JSON.stringify(lessonManifest(info, editable), null, 2) + '\n'],
        ['captions.vtt', info.vtt],
        ['captions.srt', info.srt],
        ['transcript.txt', info.transcript],
        ['lesson.html', attachPlayerVideo(info.player, 'lesson.mp4')],
        ...(info.chapters ? [['chapters.txt', info.chapters]] : []),
        ...(info.credits ? [['Credits.txt', info.credits]] : []),
        ...(info.storyboard ? [['storyboard.html', info.storyboard]] : [])
    ];
}

const sizes = {
    wide: [[1920, 1080], [1280, 720]],
    square: [[1080, 1080], [720, 720]],
    tall: [[1080, 1920], [720, 1280]]
};

export function exportProfile(preset, projectAspect) {
    const framing = Object.hasOwn(sizes, projectAspect) ? projectAspect : 'wide';
    const aspect = preset === 'youtube' ? 'wide' : preset === 'vertical' ? 'tall' : framing;
    const compact = preset === 'classroom';
    const [width, height] = sizes[aspect][Number(compact)];
    return {aspect, width, height, bitrate: compact ? 1_400_000 : 4_000_000, audioBitrate: compact ? 96_000 : 128_000};
}

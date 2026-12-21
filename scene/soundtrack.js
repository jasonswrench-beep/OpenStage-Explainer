export const maxMusicSeconds = 120;
const narrationLevels = new WeakMap();

export function validSoundtrack(value) {
    return value === undefined || !!value &&
        typeof value.take === 'string' && /^[a-f0-9]{64}$/.test(value.take) &&
        typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 64 &&
        Number.isInteger(value.volume) && value.volume >= 0 && value.volume <= 40 &&
        ['duck', 'loop', 'fade'].every(key => typeof value[key] === 'boolean');
}

export function narrationScale(samples, rate) {
    const cached = narrationLevels.get(samples);
    if (cached?.rate === rate) return cached.gain;
    const window = Math.max(1, Math.round(rate * .025));
    let peak = 0;
    let audibleEnergy = 0;
    let audibleSamples = 0;
    for (let start = 0; start < samples.length; start += window) {
        const end = Math.min(start + window, samples.length);
        let energy = 0;
        for (let i = start; i < end; i++) {
            const value = samples[i];
            peak = Math.max(peak, Math.abs(value));
            energy += value * value;
        }
        if (energy > (end - start) * .018 ** 2) {
            audibleEnergy += energy;
            audibleSamples += end - start;
        }
    }
    const rms = audibleSamples ? Math.sqrt(audibleEnergy / audibleSamples) : 0;
    const gain = rms ? Math.min(.94 / peak, 2.25, Math.max(.5, .14 / rms)) : 1;
    narrationLevels.set(samples, {rate, gain});
    return gain;
}

// Adds a single music bed to the existing mono mix. Regions are sample counts
// from that same mix, so scene holds and splits are reflected in the mute windows.
export function addSoundtrack(output, music, settings, regions, rate) {
    if (!music?.length || !settings?.volume || !output.length) return output;
    const end = settings.loop ? output.length : Math.min(output.length, music.length);
    const window = Math.max(1, Math.round(rate * .02));
    const fade = settings.fade ? Math.min(rate, Math.floor(end / 4)) : 0;
    const loopBlend = Math.min(Math.floor(music.length / 4), Math.round(rate * .025));
    const period = settings.loop ? music.length - loopBlend : music.length;
    const muteRamp = 1 / Math.max(1, Math.round(rate * .04));
    let regionIndex = 0;
    let regionEnd = regions[0]?.samples ?? end;
    let sceneGain = regions[0]?.muted ? 0 : 1;
    let duckGain = 1;
    let speechHold = 0;
    for (let start = 0; start < end; start += window) {
        const stop = Math.min(end, start + window);
        if (settings.duck) {
            // Read ahead slightly so the first syllable is audible as well.
            const lookEnd = Math.min(output.length, stop + window * 2);
            let energy = 0;
            for (let i = start; i < lookEnd; i++) energy += output[i] ** 2;
            if (energy > (lookEnd - start) * .025 ** 2) speechHold = 12;
            else speechHold = Math.max(0, speechHold - 1);
        }
        const target = speechHold ? .22 : 1;
        const nextDuck = duckGain + (target - duckGain) * (target < duckGain ? .58 : .095);
        const duckStep = (nextDuck - duckGain) / (stop - start);
        for (let i = start; i < stop; i++) {
            while (i >= regionEnd && regionIndex + 1 < regions.length) {
                regionIndex++;
                regionEnd += regions[regionIndex].samples;
            }
            const muted = regions[regionIndex]?.muted;
            sceneGain = muted ? Math.max(0, sceneGain - muteRamp) : Math.min(1, sceneGain + muteRamp);
            const index = i % period;
            let sample = music[index];
            if (settings.loop && i >= period && index < loopBlend) {
                const blend = index / loopBlend;
                sample = music[index + period] * (1 - blend) + sample * blend;
            }
            const edge = fade ? Math.min(1, i / fade, (end - i - 1) / fade) : 1;
            const musicGain = edge * duckGain * sceneGain * settings.volume / 100;
            output[i] = Math.max(-1, Math.min(1, output[i] + sample * musicGain));
            duckGain += duckStep;
        }
    }
    return output;
}

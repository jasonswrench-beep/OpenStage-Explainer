const defaults = {volume: 16, duck: true, loop: true, fade: true};

export function audioMixerPanel(api) {
    const id = name => document.getElementById(name);
    const dialog = id('audioMixDialog');
    const file = id('audioMixFile');
    const player = id('audioMixPlayer');
    const notice = id('audioMixNotice');
    let track;
    let imported;
    let generation = 0;
    let busy = false;

    function controls() {
        id('audioMixName').textContent = track?.name ?? 'No music selected';
        id('audioMixOptions').hidden = !track;
        id('audioMixRemove').disabled = !track || busy;
        id('audioMixApply').disabled = busy;
        id('audioMixImport').disabled = busy;
        id('audioMixPreview').disabled = busy;
        id('audioMixVolumeValue').textContent = id('audioMixVolume').value + '%';
    }

    function settings() {
        return {
            soundtrack: track && {...track, volume: Number(id('audioMixVolume').value),
                duck: id('audioMixDuck').checked, loop: id('audioMixLoop').checked, fade: id('audioMixFade').checked},
            evenNarration: id('audioMixNormalize').checked,
            musicMuted: !!track && id('audioMixMuteScene').checked
        };
    }

    function releasePreview() {
        player.pause();
        player.hidden = true;
        if (player.src.startsWith('blob:')) URL.revokeObjectURL(player.src);
        player.removeAttribute('src');
        player.load();
    }

    id('openAudioMix').onclick = () => {
        const state = api.current();
        if (!state) return;
        api.pause();
        imported = undefined;
        track = state.soundtrack;
        const saved = track ?? defaults;
        id('audioMixNormalize').checked = state.evenNarration;
        id('audioMixMuteScene').checked = state.musicMuted;
        id('audioMixMuteLabel').textContent = 'Mute music in scene ' + state.sceneNumber;
        id('audioMixVolume').value = String(saved.volume);
        id('audioMixDuck').checked = saved.duck;
        id('audioMixLoop').checked = saved.loop;
        id('audioMixFade').checked = saved.fade;
        notice.textContent = '';
        controls();
        dialog.showModal();
    };
    id('audioMixCancel').onclick = () => dialog.close();
    dialog.onclose = () => {
        generation++;
        imported = undefined;
        busy = false;
        releasePreview();
    };
    dialog.oncancel = event => { if (id('audioMixCancel').disabled) event.preventDefault(); };
    id('audioMixImport').onclick = () => file.click();
    id('audioMixVolume').oninput = controls;
    id('audioMixRemove').onclick = () => {
        track = undefined;
        imported = undefined;
        releasePreview();
        controls();
    };
    file.onchange = async () => {
        const selected = file.files?.[0];
        file.value = '';
        if (!selected || !dialog.open || busy) return;
        const operation = generation;
        busy = true;
        controls();
        releasePreview();
        notice.textContent = 'Opening music…';
        try {
            const decoded = await api.decode(selected);
            if (generation !== operation) return;
            imported = decoded;
            track = {...defaults, take: '', name: selected.name.replace(/\.[^.]+$/, '').trim().slice(0, 64) || 'Background music'};
            notice.textContent = (decoded.length / api.rate).toFixed(1) + ' seconds ready';
        } catch (error) {
            if (generation === operation) notice.textContent = error.message;
        } finally {
            if (generation === operation) {
                busy = false;
                controls();
            }
        }
    };
    id('audioMixPreview').onclick = async () => {
        try {
            api.preview(player, settings(), imported);
            player.hidden = false;
            await player.play();
        } catch (error) {
            if (dialog.open) notice.textContent = error.message;
        }
    };
    id('audioMixApply').onclick = async () => {
        if (busy) return;
        busy = true;
        id('audioMixCancel').disabled = true;
        controls();
        try {
            await api.apply(settings(), imported);
            dialog.close();
        } catch (error) {
            notice.textContent = error.message;
        } finally {
            busy = false;
            id('audioMixCancel').disabled = false;
            controls();
        }
    };
}

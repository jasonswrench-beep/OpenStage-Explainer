import {importMotion} from './motionClips.js';

export function motionPanel(api) {
    const id = name => document.getElementById(name);
    const dialog = id('motionDialog');
    const select = id('motionChoice');
    const file = id('motionFile');
    const status = id('motionNotice');
    let request;
    let incoming;

    function picks(selected) {
        select.replaceChildren(new Option('Choose a clip', ''));
        for (const clip of api.project().motionClips ?? []) select.add(new Option(clip.name, clip.id));
        if (incoming) select.add(new Option(incoming.name, incoming.id));
        select.value = selected ?? '';
        actions();
    }

    function actions() {
        const selected = select.value;
        const preparing = !!request;
        id('motionApply').disabled = preparing || !selected;
        id('motionImport').disabled = preparing;
        id('motionDetach').disabled = preparing || !api.card()?.motionClip;
        id('motionDelete').disabled = preparing || !selected || selected === incoming?.id ||
            api.project().cards.some(card => card.motionClip?.id === selected);
    }

    id('openMotion').onclick = () => {
        const card = api.card();
        if (!card) return;
        const settings = card.motionClip;
        incoming = undefined;
        status.textContent = '';
        id('motionPosition').value = settings?.position ?? 'Center';
        id('motionSize').value = settings?.size ?? 'Medium';
        id('motionLoop').checked = settings?.loop ?? false;
        picks(settings?.id);
        api.pause();
        dialog.showModal();
    };
    id('motionCancel').onclick = () => dialog.close();
    dialog.onclose = () => {
        request?.abort();
        request = undefined;
        incoming = undefined;
    };
    select.onchange = actions;
    id('motionImport').onclick = () => file.click();
    file.onchange = async () => {
        const picked = file.files?.[0];
        file.value = '';
        if (!picked || request || !dialog.open) return;
        const controller = new AbortController();
        request = controller;
        actions();
        status.textContent = 'Reading animation…';
        try {
            const clip = await importMotion(picked, controller.signal, percent => {
                if (request === controller) status.textContent = 'Reading frames… ' + percent + '%';
            });
            if (request !== controller) return;
            incoming = clip;
            picks(clip.id);
            status.textContent = 'Clip ready. Choose where to place it on the stage.';
        } catch (error) {
            if (request === controller) status.textContent = error.message;
        } finally {
            if (request === controller) {
                request = undefined;
                actions();
            }
        }
    };

    async function change(apply) {
        const controller = new AbortController();
        request = controller;
        actions();
        id('motionCancel').disabled = true;
        try {
            await apply();
            if (request === controller) dialog.close();
        } catch (error) {
            if (request === controller) status.textContent = error.message;
        } finally {
            id('motionCancel').disabled = false;
            if (request === controller) {
                request = undefined;
                actions();
            }
        }
    }
    dialog.oncancel = event => { if (id('motionCancel').disabled) event.preventDefault(); };
    id('motionApply').onclick = () => change(() => api.apply(select.value, incoming, {
        position: id('motionPosition').value, size: id('motionSize').value, loop: id('motionLoop').checked
    }));
    id('motionDetach').onclick = () => change(() => api.detach());
    id('motionDelete').onclick = () => change(() => api.remove(select.value));
}

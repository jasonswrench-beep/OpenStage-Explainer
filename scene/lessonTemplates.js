import {maxScenes} from './duration.js';
import {icons} from './lesson.js';
import {applySceneCollection,sceneCollection} from './sceneCollections.js';
import {teachingKits} from './teachingKits.js';
import {design, rooms, templates as layouts} from './design.js';

const defaults = [
    ['Concept explanation', ['What does active listening mean?', 'It means checking what you heard before offering advice.', 'Try restating the other person’s main point.'], ['Definition', 'Definition', 'Recap'], ['Speech', 'Listen', 'Check']],
    ['Worked example', ['Start with twelve tickets.', 'Sell five tickets, then subtract five from twelve.', 'Seven tickets remain. Check by adding five and seven.'], ['Definition', 'Process', 'Recap'], ['Text', 'Steps', 'Check']],
    ['Two-person dialogue', ['Could we review the new deadline?', 'Yes. The report is due tomorrow.', 'So we have one day less. Did I get that right?'], ['Workplace dialogue', 'Workplace dialogue', 'Workplace dialogue'], ['Conversation', 'Calendar', 'Listen']],
    ['Reflection activity', ['Think of a time you misunderstood a coworker.', 'What did you assume before you checked?', 'Write one question you could ask next time.'], ['Definition', 'Recap', 'Classic'], ['Idea', 'Question', 'Pencil']]
];

const basicTemplates = defaults.map(([name,lines,choices,art]) => ({
    name, lines,
    scenes: choices.map((layout, index)=>({layout, art: art[index], ...(layout === 'Workplace dialogue' ? {place:'Office'} : {})}))
}));
export const builtInTemplates = [...basicTemplates, ...teachingKits.map(kit=>({
    name:kit.title,lines:kit.phases.map(phase=>phase.line),
    scenes:kit.phases.map(phase=>({
        layout:'Workplace dialogue',art:phase.art,place:kit.place,setup:phase.name,speaker:phase.speaker
    }))
}))];

function validScene(scene) {
    return scene && layouts.includes(scene.layout) && icons.includes(scene.art) &&
        (scene.place === undefined || rooms.includes(scene.place)) &&
        (scene.setup === undefined || Boolean(sceneCollection(scene.setup))) &&
        (scene.speaker === undefined || scene.layout==='Workplace dialogue' && ['Left','Right'].includes(scene.speaker));
}

export function validTemplateScenes(scenes) {
    return scenes === undefined || Array.isArray(scenes) && scenes.length > 0 && scenes.length <= maxScenes && scenes.every(validScene);
}

function cleanedScene({layout, art, place, setup, speaker}) {
    return {layout,art,...(place?{place}:{}),...(setup?{setup}:{}),...(speaker?{speaker}:{})};
}

export function templateFromProject(project, name) {
    return {name, scenes: project.cards.map((card,index)=>{
        const view = design(card,index);
        return cleanedScene({layout:view.layout,art:card.art,place:view.place});
    })};
}

export function readTemplates(storage) {
    try {
        const stored = JSON.parse(storage.getItem('explainer-lesson-templates-v1') || '[]');
        if (!Array.isArray(stored)) return [];
        return stored.slice(0,12).filter(item=>item && typeof item.name === 'string' &&
            item.name.trim() && item.name.length <= 55 && Array.isArray(item.scenes) && validTemplateScenes(item.scenes))
            .map(item=>({name:item.name,scenes:item.scenes.map(cleanedScene)}));
    } catch { return []; }
}

export function writeTemplates(storage, templates) {
    try {
        storage.setItem('explainer-lesson-templates-v1', JSON.stringify(templates));
        return true;
    } catch { return false; }
}

export function templateScript(template) {
    return template.scenes.map((scene,index)=>scene.art + ' | ' +
        (template.lines?.[index] || 'Replace this line with what you want to say in scene ' + (index + 1) + '.')).join('\n');
}

export function applyTemplate(cards, scenes) {
    if (!scenes || !validTemplateScenes(scenes)) return;
    cards.forEach((card,index)=>{
        const scene=scenes[index];
        if (!scene) return;
        const {layout,art,place,setup,speaker}=scene;
        if(setup)applySceneCollection(card,index,setup,Boolean(card.dialogueLine));
        else card.layout=layout;
        card.art=art;
        card.originalArt=art;
        if (place) card.place=place;
        if(layout==='Workplace dialogue'&&!card.dialogueLine)card.speaker=speaker??(index%2?'Right':'Left');
    });
}

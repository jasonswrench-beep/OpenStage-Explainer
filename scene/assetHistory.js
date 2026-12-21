const storageKey = 'explainer-asset-history-v1';
export const assetId = (group, name) => group + '\u001f' + name;

export function assetHistory(storage) {
    const bounded = values => Array.isArray(values) ?
        [...new Set(values.filter(value=>typeof value==='string'&&value.length<=120))].slice(0,60) : [];
    let favorites=[], recent=[];
    try {
        const entry=JSON.parse(storage.getItem(storageKey)||'{}');
        favorites=bounded(entry.favorites);
        recent=bounded(entry.recent);
    } catch {}
    const save=()=>{
        try { storage.setItem(storageKey,JSON.stringify({favorites,recent})); } catch {}
    };
    return {
        matches(id,filter) { return filter==='favorites'?favorites.includes(id):filter==='recent'?recent.includes(id):true; },
        recentIndex(id) { return recent.indexOf(id); },
        favorite(id) { return favorites.includes(id); },
        toggle(id) {
            favorites=favorites.includes(id)?favorites.filter(name=>name!==id):[id,...favorites].slice(0,60);
            save();
        },
        used(id) {
            recent=[id,...recent.filter(name=>name!==id)].slice(0,18);
            save();
        }
    };
}

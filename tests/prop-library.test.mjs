import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {illustrations,propByDigest,propGroups,matchesProp} from '../dist/scene/propCatalog.js';
import {addProp,propPosition,validProps} from '../dist/scene/props.js';
import {validMedia} from '../dist/scene/media.js';
import {inspect} from '../dist/scene/backgroundAssets.js';

// Geometry and media references are independent of the live character renderer.
globalThis.window={OpenStageActors:{list:[{id:'puppet-blue',name:'Blue puppet'}]}};
globalThis.IntersectionObserver=class {};
const {disposeLibraryItem,existingMedia,illustrationDraft,placeIllustration}=await import('../dist/scene/propLibrary.js');
const {geometry,defaults}=await import('../dist/scene/blocking.js');
const folder=new URL('../dist/scene/illustrations/',import.meta.url);
const get=(e,ext)=>readFileSync(new URL(e.no+'.'+ext,folder));
const sha=b=>createHash('sha256').update(b).digest('hex');
const item=e=>({id:e.id.slice(0,16),name:e.name,credit:'',originalId:e.id,
 data:'data:image/png;base64,'+get(e,'png').toString('base64')});

test('all 61 illustrations have unique source and packed IDs, valid thumbnails and transparent artwork',()=>{
 assert.deepEqual(illustrations.map(e=>e.no),Array.from({length:61},(_,i)=>String(i+1).padStart(2,'0')));
 assert.equal(readdirSync(folder).length,122);
 assert.equal(propByDigest.size,122);
 assert.equal(new Set(illustrations.map(e=>e.name)).size,61);
 assert.deepEqual(new Set(illustrations.map(e=>e.group)),new Set(propGroups));
 let bytes=0;
 for(const e of illustrations){
  assert.equal(propByDigest.get(e.source),e);
  assert.equal(propByDigest.get(e.id),e);
  assert.match(e.source,/^[a-f0-9]{64}$/);
  assert(e.room>=1&&e.room<=52);
  assert(validMedia([item(e)]));
  const png=get(e,'png'),webp=get(e,'webp');
  assert.equal(sha(png),e.thumb);
  assert.equal(sha(webp),e.id);
  assert.equal(inspect(png),'png');assert.equal(inspect(webp),'webp');
  assert(png.readUInt32BE(16)<=260&&png.readUInt32BE(20)<=206);
  assert.equal(webp.toString('ascii',12,16),'VP8X');
  assert(webp[20]&16,e.name);
  bytes+=png.length+webp.length;
 }
 assert(bytes<12_000_000);
});

test('prop search handles stable numbers, synonyms, settings and accent marks',()=>{
 const find=q=>illustrations.filter(e=>matchesProp(e,q)).map(e=>e.no);
 for(const e of illustrations)assert.deepEqual(find('OS-'+e.no),[e.no]);
 assert.deepEqual(find('6'),['06']);
 assert.deepEqual(find('card reader'),['46']);
 assert.deepEqual(find('hard hat'),['44']);
 assert.deepEqual(find('open box'),['11']);
 assert.deepEqual(find('cafe counter'),find('Café Counter'));
 assert(find('cafe counter').includes('57'));
 assert(matchesProp(illustrations[0],'study','Library study area'));
 assert.deepEqual(find('nothing matches here'),[]);
});

test('initial placement stays inside the stage across aspect ratios, scenery, layers and presenter layouts',()=>{
 for(const e of illustrations){
  const media=item(e),png=get(e,'png'),w=png.readUInt32BE(16),h=png.readUInt32BE(20);
  const factor=Math.min(240/w,230/h),frame={width:w*factor,height:h*factor};
  for(const height of [540,960,960*16/9])for(const layout of ['Definition','Workplace dialogue'])
   for(const bg of [undefined,{floor:50,fullFrame:true},{floor:80,fullFrame:true},{floor:65}])for(const showDesk of [true,false]){
    const blocking={...defaults(),showDesk},card={text:'An example.',layout,background:bg,blocking};
    const p=addProp(blocking,'Image',media),project={cards:[card],media:[media]};
    placeIllustration(card,0,project,p,e,height,frame);
    const {W}=geometry(height,blocking,bg);
    const pos=propPosition(p,W,bg),half=frame.width*pos.size/2;
    const label=JSON.stringify([e.no,height,bg,showDesk,pos.x,pos.y,W]);
    assert(validProps(blocking.props),label);
    assert(pos.x>=half&&pos.x<=W-half&&pos.y>=frame.height*pos.size&&pos.y<=300,label);
    assert.equal(p.front,['tabletop','counter','barrier'].includes(e.place));
    if(e.place!=='floor')assert.equal(!!p.behind,e.place==='back');
   }
 }
});

test('reusing a PNG, existing project media and a placed instance preserves user artwork',()=>{
 const e=illustrations[0],m=item(e),original={id:e.id},p={kind:'Image',mediaId:m.id};
 const shared={media:[m],backgrounds:[original],cards:[{blocking:{props:[p]}}]};
 assert.equal(existingMedia(shared,e),m);
 const source={...m,originalId:e.source};
 assert.equal(existingMedia({media:[source]},e),source);
 disposeLibraryItem(shared,p);
 assert.equal(shared.media.length,1);
 shared.cards[0].blocking.props=[];
 for(const values of [{description:'Custom text'},{credit:'Author'},{name:'Renamed'},{originalId:e.source},{sharedBackground:true}]){
  const project={...shared,media:[{...m,...values}]};
  disposeLibraryItem(project,p);
  assert.equal(project.media.length,1);
 }
 for(const other of [{setups:[{setup:{blocking:{props:[p]}}}]},{brand:{logoId:m.id}}]){
  disposeLibraryItem({...shared,...other},p);
  assert.equal(shared.media.length,1);
 }
 disposeLibraryItem(shared,p);
 assert.equal(shared.media.length,0);assert.equal(shared.backgrounds.length,0);
});

test('a seventh prop is rejected without modifying the live lesson',()=>{
 const blocking=defaults();
 for(let i=0;i<6;i++)addProp(blocking,'Planter');
 const project={cards:[{text:'Full stage',blocking}]},before=structuredClone(project);
 assert.throws(()=>illustrationDraft(project,0,illustrations[0],{item:item(illustrations[0])},540),/Six props/);
 assert.deepEqual(project,before);
});

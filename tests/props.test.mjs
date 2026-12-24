import test from 'node:test';
import assert from 'node:assert/strict';
import {addProp,validProps,propPosition,propMotion,splitProps,itemPhase,measureProp} from '../dist/scene/props.js';
import {maxMs} from '../dist/scene/duration.js';
import {holdTime,durationOf,changeEffect,layerOf,setRange,travelOffsets,viewBounds} from '../dist/scene/propMotion.js';
import {visible} from '../dist/scene/intervals.js';
import {checkPropMedia,mergePictures,propOriginals,removeMedia,sceneMedia,usedMedia,validMedia} from '../dist/scene/media.js';

const original={id:'prop0',kind:'Bookshelf',color:'Ocean',size:100,z:35,x:42,front:false,text:'',reveal:'Still'};
const pic={id:'0123456789abcdef',name:'Pine',credit:'',data:'data:image/png;base64,iVBORw0KGgo',originalId:'a'.repeat(64)};
const source={id:pic.originalId,name:pic.name,width:1728,height:2304};
const sprite={...original,kind:'Image',mediaId:pic.id,text:pic.name,front:true,z:99,size:106};
const scene=(prop=original,ms=5000)=>({ms,blocking:{props:[{...prop}]}});
const offsets={Left:-250,Right:421,Above:-192,Below:366};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);

test('old prop shows keep their original timing and symmetric reveal',()=>{
 for(const reveal of ['Still','Rise','Fade','Pop']){
  const p={...original,reveal},c=scene(p);
  assert(validProps([p]));assert.equal(durationOf(p),320);
  for(const t of [0,40,160,320,730,2500,4850,4999,5000]){
   const u=reveal==='Still'?1:Math.min(1,t/320,(5000-t)/320);
   const m=propMotion(c,p,t,false,offsets);
   close(m.alpha,u);close(m.x,0);
   close(m.y,reveal==='Rise'?28*(1-u)**2:0);
   close(m.scale,reveal==='Pop'?1-.42*(1-u)**3+.06*Math.sin(u*Math.PI):1)
  }
 }
});
test('choosing a slide at one end preserves the other end and uses scene time',()=>{
 const c=scene(),p=c.blocking.props[0];
 changeEffect(p,'reveal','Right');assert.equal(p.exit,'Still');assert.equal(durationOf(p),600);
 changeEffect(p,'exit','Above');p.travelMs=1000;
 c.intervals={prop0:[500,3700]};
 assert(!visible(c,'prop0',499));assert(!visible(c,'prop0',3700));
 const at=t=>propMotion(c,p,t,false,offsets);
 assert.deepEqual(at(500),{x:421,y:0,alpha:1,scale:1,shadow:1});
 close(at(1000).x,210.5);close(at(1000).alpha,1);close(at(1000).shadow,1);
 close(at(3200).y,-96);close(at(3200).shadow,.125);close(at(3700).shadow,0);
 close(at(3700).y,-192);close(at(2900).x,0);
 const reduced=propMotion(c,p,500,true,offsets);
 close(reduced.x,0);close(reduced.y,0);assert.equal(reduced.alpha,1);
 assert.equal(holdTime(c,p),2100)
});
test('all four edges clear the camera for portrait, landscape and zoomed crops',()=>{
 for(const [G,W,cam] of [
  [{w:960,h:540},1600/3,{x:0,y:0,z:1}],
  [{w:880,h:1060},390,{x:65,y:35,z:1.7}],
  [{w:960,h:960},300,{x:36,y:40,z:2.2}],
  [{w:960,h:1706},300*960/1706,{x:31,y:11,z:1.1}]]){
  const edges=viewBounds(G,W,cam),scale=G.w/W;
  const x=t=>(t-cam.x)*cam.z*scale,y=t=>(t-cam.y)*cam.z*scale+(G.h-300*scale)/2;
  close(x(edges.left),0);close(x(edges.right),G.w);close(y(edges.top),0);close(y(edges.bottom),G.h);
  const dx=70,dy=203,w=148,h=223,b=15,move=travelOffsets(edges,dx,dy,w,h,b);
  assert(x(dx+move.Left+w)<0);assert(x(dx+move.Right-w)>G.w);
  assert(y(dy+move.Above+b)<0);assert(y(dy+move.Below-h)>G.h);
 }
});
test('short moves meet at rest, ending after a scene hold, with no overshoot',()=>{
 const p={...sprite,reveal:'Above',exit:'Left',travelMs:2000};
 const c={...scene(p,800),hold:500,intervals:{prop0:[1200,null]}};
 const at=t=>propMotion(c,p,t,false,offsets);
 close(at(1200).y,offsets.Above);close(at(1250).y,0);close(at(1250).x,0);close(at(1300).x,offsets.Left);
 for(let t=1200;t<=1300;t++){
  const m=at(t);assert(m.y<=0&&m.y>=offsets.Above&&m.x<=0&&m.x>=offsets.Left);assert.equal(m.alpha,1)
 }
});
test('an explicit layer wins over position while lift leaves sorting and scale intact',()=>{
 const at=p=>propPosition({...original,...p},540,{floor:72});
 const back=at({z:0}),front=at({z:100});
 assert(back.y<front.y&&back.size<front.size&&back.order<front.order);
 assert(at({z:100,behind:true}).order<back.order);
 assert(at({z:0,front:true}).order>front.order);
 assert.equal(layerOf(sprite),'In front of characters');assert.equal(layerOf(original),'Use depth');
 const v=at({lift:31,z:100});close(front.y-v.y,93);close(v.size,front.size);close(v.order,front.order)
 // The same lift in a narrow frame shrinks with the prop, so an object stays on its counter.
 const tall=p=>propPosition({...original,...p},255,{floor:72});
 const low=tall({z:100}),high=tall({z:100,lift:31});close(high.size,v.size/2);close(low.y-high.y,46.5)
});
test('splits preserve a moving prop and a staged chart, including a second split',()=>{
 const p={...original,kind:'Bar chart',revealItems:true,reveal:'Below',exit:'Left',travelMs:600};
 const main=scene(p);main.intervals={prop0:[200,4700]};
 const exercise=(c,cut,offset)=>{
  const parts=[0,1].map(n=>{
   const part=structuredClone(c);delete part.intervals;part.ms=n?c.ms-cut:cut;
   splitProps(c,part,cut,!!n);assert(validProps(part.blocking.props));return part
  });
  for(const [j,part] of parts.entries()){
   for(let t=0;t<part.ms;t+=19){
    const global=t+offset+(j?cut:0),show=visible(main,'prop0',global),q=part.blocking.props[0];
    assert.equal(!!q&&visible(part,'prop0',t),show);
    if(!show)continue;
    assert.deepEqual(propMotion(part,q,t,false,offsets),propMotion(main,p,global,false,offsets));
    close(itemPhase(part,q,t,false),itemPhase(main,p,global,false))
   }
  }
  return parts
 };
 const [,b]=exercise(main,460,0);exercise(b,3930,460);exercise(main,122,0);exercise(main,4900,0);
 assert(b.blocking.props[0].trim);setRange(b,'prop0',[0,null]);
 assert(!b.blocking.props[0].trim)
});
test('unknown fields, invalid image IDs, opposing layers and unbounded values fail validation',()=>{
 assert(validProps([sprite]));assert(validProps([{...sprite,size:250}]));
 for(const changes of [{mediaId:''},{mediaId:null},{kind:'Bench'},{behind:true},{exit:'Outside'},{travelMs:0},{lift:101},{lift:-1},{size:251},{size:9},{trim:[1]},{trim:[1,maxMs+1]},{trim:[null,0]},{layer:'front'},{src:'https://example.invalid/'}]){
  assert(!validProps([{...sprite,...changes}]),JSON.stringify(changes))
 }
 assert(!validProps([{...original,size:49}]));assert(!validProps([original,original]));
 const s={host:3,guest:5};
 for(let i=0;i<6;i++)assert.equal(addProp(s,'Image',pic).id,'prop'+i);
 assert(!addProp(s,'Image',pic));assert(validProps(s.props))
});
test('image measurement ignores alpha noise and preserves the proportions of the visible artwork',()=>{
 const a=new Uint8ClampedArray(4*8*12);
 a[3]=1;a[a.length-1]=2;
 for(let y=2;y<10;y++)for(let x=2;x<6;x++)a[(y*8+x)*4+3]=255;
 const prior=globalThis.document;
 let scans=0;
 try{
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData(){scans++;return {data:a}}})})};
  const image={naturalWidth:8,naturalHeight:12},frame=measureProp(image);
  assert.equal(frame.x,2);assert.equal(frame.y,2);assert.equal(frame.width/frame.height,.5);
  assert.equal(frame,measureProp(image));assert.equal(scans,1);
  a.fill(0);assert.throws(()=>measureProp({...image}),/visible object/)
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});
test('scene transfers remap collisions, deduplicate originals and preserve artwork in use',()=>{
 const card=scene(sprite),project={cards:[card],media:[pic],backgrounds:[source]};
 card.mediaId=pic.id;
 card.blocking.props.push({...sprite,id:'prop1'});
 checkPropMedia(project);
 assert.equal(usedMedia(project,pic.id),1);assert(!removeMedia(project,pic.id));assert.equal(propOriginals(project).length,1);
 const copied=sceneMedia(project,card);
 const other={...pic,name:'Other',originalId:undefined};
 const clone=structuredClone(card),next=mergePictures(clone,{media:[other]},copied);
 assert.notEqual(clone.mediaId,pic.id);assert.equal(clone.blocking.props[0].mediaId,clone.mediaId);
 assert.equal(clone.blocking.props[1].mediaId,clone.mediaId);
 assert.equal(next.media.length,2);assert.deepEqual(next.backgrounds,[source]);
 assert.equal(mergePictures(structuredClone(card),next,copied).media.length,2);
 assert.equal(card.mediaId,pic.id);
 const shelf=mergePictures(structuredClone(card),{},copied,true);
 assert(validMedia(shelf.media));assert(!shelf.media[0].originalId);assert.deepEqual(shelf.backgrounds,[]);
 assert.throws(()=>checkPropMedia({...project,media:[]}),/missing/);
 assert.throws(()=>sceneMedia({...project,backgrounds:[]},card),/missing/);
 project.cards=[];project.setups=[{setup:card}];assert(!removeMedia(project,pic.id));
 project.setups=[];assert(removeMedia(project,pic.id));assert.deepEqual(project.backgrounds,[])
});

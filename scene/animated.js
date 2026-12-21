// Bridge between the standalone editor's character catalog and the local rig renderer.
// The original character names and order stay intact for existing .osexplain projects.
import {wireEyes,eyeKeys} from './eyes.js';
const engine = window.OpenStageActors;
const shortNames = {
  'adult-olive': 'Man in olive shirt', 'adult-teal': 'Woman in teal',
  'architect': 'Architect', 'boy-navy': 'Boy in navy', 'boy-rust': 'Boy in rust',
  'carpenter': 'Carpenter', 'creative-instructor': 'Creative instructor',
  'crutch-user': 'Forearm-crutch user', 'feline-red': 'Feline in red',
  'gemini-boy': 'Boy in green', 'gemini-girl': 'Girl in blue',
  'gemini-man': 'Man in navy blazer', 'gemini-woman': 'Woman in burgundy',
  'girl-coral': 'Girl in coral', 'girl-pink': 'Girl in pink',
  'nurse': 'Nurse', 'puggle': 'Puggle', 'puppet-blue': 'Blue puppet',
  'puppet-green': 'Green puppet', 'puppet-orange': 'Orange puppet', 'puppet-red': 'Red puppet',
  'scientist': 'Scientist', 'senior-cream': 'Grandfather in cream',
  'senior-green': 'Grandfather in green', 'senior-olive': 'Grandfather in olive',
  'senior-plum': 'Grandmother in plum', 'senior-rose': 'Grandmother in rose',
  'senior-terracotta': 'Grandmother in terracotta', 'student-kurti': 'Student in teal kurti',
  'tech-field': 'Field technician', 'wheelchair-user': 'Wheelchair user',
};
const actors = new Map();
for (const item of engine.list) {
  if (item.id === 'instructor' || item.id === 'coach') continue;
  const name = shortNames[item.id] || item.name;
  if (!name || name.length > 28 || actors.has(name)) throw Error('Invalid animated character name for ' + item.id);
  actors.set(name, item);
}
const hero = [...actors.keys()].find(name => actors.get(name).id === 'puppet-blue') || actors.keys().next().value;
const partner = [...actors.keys()].find(name => actors.get(name).id === 'puppet-green')
  || [...actors.keys()].find(name => name !== hero);
export const isAnimated = person => actors.has(person);
export const animatedCollection = 'Animated cast';
export function addCast(library, groups) {
  if (!hero) throw Error('The animated cast has no characters.');
  const index = groups.push(animatedCollection) - 1;
  for (const name of new Set([hero, ...actors.keys()])) {
    if (Object.hasOwn(library, name)) throw Error('Duplicate character name ' + name);
    library[name] = {groups: [index], animated: actors.get(name).name};
  }
}

const movements = {
  Default: 'auto', 'At rest': 'neutral', Present: 'present', Wave: 'wave',
  'Point to board': 'point', 'Cross body': 'cross', 'Cover face': 'cover',
  'Wide arms': 'wide', 'Raise arms': 'raise', 'Shoulder check': 'shoulder', 'March in place':'walk', Nod:'nod'
};
export const animatedGestures = Object.keys(movements);
export const extraGestures = ['At rest', 'Cross body', 'Cover face', 'Wide arms', 'Raise arms', 'Shoulder check','March in place','Nod'];
export const equipment=name=>actors.has(name)?engine.actor(actors.get(name).id)?.mobility?.type:undefined;
export function choicesFor(name,view){
  if(view&&view!=='front')return engine.hasViewArms(actors.get(name)?.id,view)?
    animatedGestures.filter(k=>k!=='March in place'||engine.hasViewWalk(actors.get(name).id,view)):['Default','At rest','Nod'];
  const mode=equipment(name);
  if(mode==='forearm-crutches')return ['Default','At rest','Nod'];
  return animatedGestures.filter(k=>!mode||k!=='March in place')
}
const handNames = {auto:'Automatic',original:'Original',open:'Open palm',point:'Point',fist:'Fist',
  'thumbs-up':'Thumbs up','thumbs-down':'Thumbs down',relaxed:'Relaxed','palm-up':'Palm up',
  'raised-finger':'Index finger',grip:'Grip',pinch:'Pinch','two-fingers':'Two fingers',
  'three-fingers':'Three fingers',pen:'Pen',object:'Hold object'};
export function validRig(rig) {
  if(rig===undefined)return true;
  return !!rig&&typeof rig==='object'&&!Array.isArray(rig)&&
    Object.keys(rig).every(k=>['hands','wrists','expression','tilt','view',...eyeKeys].includes(k))&&
    window.RigFace.validEyes(rig)&&
    (!Object.hasOwn(rig,'view')||engine.views.slice(1).includes(rig.view))&&
    (!Object.hasOwn(rig,'tilt')||Number.isFinite(rig.tilt)&&Math.abs(rig.tilt)<=8)&&
    (!Object.hasOwn(rig,'wrists')||Array.isArray(rig.wrists)&&rig.wrists.length===2&&rig.wrists.every(k=>Number.isInteger(k)&&Math.abs(k)<=55))&&
    (!Object.hasOwn(rig,'expression')||window.RigFace.expressions.includes(rig.expression))&&
    (!Object.hasOwn(rig,'hands')||Array.isArray(rig.hands)&&rig.hands.length===2&&rig.hands.every(k=>typeof k==='string'&&Object.hasOwn(handNames,k)));
}
export function settingsFor(person,rig){
  const copy=structuredClone(rig||{});
  if(!window.RigFace.humanEyes(actors.get(person)?.id))for(const key of eyeKeys)delete copy[key];
  if(equipment(person)==='forearm-crutches')delete copy.hands;
  if(equipment(person))delete copy.wrists;
  return Object.keys(copy).length?copy:undefined
}
// Store a design's material with the person. The direction, expression and
// timing belong to the role, including when a recurring character changes.
export function castRig(rig,look){
  const copy={...rig};
  delete copy.eyeStyle;
  if(look?.eyeStyle)copy.eyeStyle=look.eyeStyle;
  return Object.keys(copy).length?copy:undefined
}
export function sceneRig(card,key){
  const rig=card[key+'Rig'],look=card[key+'Look'];
  return look?.eyeStyle?castRig(rig,look):rig
}
function poseFor(action, pose) {
  if (action && action !== 'Default' && Object.hasOwn(movements, action)) return movements[action];
  if (action === 'Ask') return 'present';
  if (pose === 'Point') return 'point';
  return pose === 'Listen' ? 'listen' : 'auto';
}

// Load only visible portraits and actors used on stage. One promise per actor also
// prevents the moving preview from issuing duplicate requests while images decode.
const pending = new Map();
const actorKey=(name,view='front')=>name+'|'+view;
const readyFor=(name,view='front')=>isAnimated(name)&&engine.viewReady(actors.get(name).id,view);
export function prepareActor(name,view='front') {
  if (!isAnimated(name)||readyFor(name,view))return Promise.resolve();
  const key=actorKey(name,view);
  if (!pending.has(key)) {
    pending.set(key,Promise.resolve().then(()=>engine.load(actors.get(name).id,view))
      .finally(()=>pending.delete(key)));
  }
  return pending.get(key);
}

export function campusLesson(project,people) {
  animatedExample(project);
  if(people){
    project.castList[0].person='Woman in teal';
    project.castList[1].person='Man in olive shirt';
  }
  for(const [i,card] of project.cards.entries()) {
    if(people){
      card.host=project.castList[0].person;
      if(card.guest)card.guest=project.castList[1].person;
      if(!i)card.visualDescription='Maya stands to the left of a blank whiteboard and introduces active listening.';
    }
    card.place='Campus classroom';
    card.blocking.host=3;
    card.blocking.guest=5;
    card.blocking.props=[];
    if(i===1)card.visualDescription='Eli speaks to Maya in front of a blank classroom whiteboard.';
  }
}
export async function prepareCast(project) {
  // The first review copy kept the style alongside the blink times.
  // Read those files too, without assigning the old eyes to a recast role.
  for(const card of project.cards)for(const key of ['host','guest']){
    const rig=card[key+'Rig'];
    if(!rig?.eyeStyle)continue;
    card[key+'Look']={eyeStyle:rig.eyeStyle,...card[key+'Look']};
    const motion=castRig(rig);
    if(motion)card[key+'Rig']=motion;
    else delete card[key+'Rig']
  }
  for(const card of project.cards)for(const role of ['host','guest']){
    const name=card[role];
    if(card[role+'Facing']&&isAnimated(name)&&!equipment(name))
      await Promise.all(engine.views.map(view=>prepareActor(name,view)));
    else await prepareActor(name,card[role+'Rig']?.view)
  }
}
function paint(ctx, name, x, y, width, height, time, pose, talking, rig, voice,track,gaze,reversed=false,amount,headResponse,routed) {
  ctx.save();
  try {
    const progress = amount!==undefined&&['present','cross','wide','point','wave'].includes(pose)?amount:pose === 'cover' ? Math.min(1, Math.max(0, time / .85)) : pose==='shoulder' ? time%12/12 : pose==='nod'?time%2.6/2.6:1;
    const id=actors.get(name).id;
    const eye=window.RigFace.eyePerformance(id,time,rig||{},gaze,reversed);
    const ok = engine.draw(ctx, id, x, y, width, height, {time, pose, talking, progress,headResponse,routed,
      view:rig?.view||'front',handChoice:rig?.hands,wrists:equipment(name)?undefined:rig?.wrists,
      expression:rig?.expression,tilt:rig?.tilt,...eye,voice,track,inPlace:pose==='walk'});
    if (!ok) throw Error('Could not draw ' + name + '. Reopen the preview and try again.');
  } finally { ctx.restore(); }
}
const repainting = new Set();
export function drawAnimated(ctx, name, pose, ms, level, action, mirror = false, ground = 0, performance = {}) {
  if (!isAnimated(name)) return false;
  const view=performance.rig?.view;
  if (!readyFor(name,view)) {
    const key=actorKey(name,view);
    if (!repainting.has(key)) {
      repainting.add(key);
      prepareActor(name,view).then(() => window.dispatchEvent(new Event('castready')))
        .catch(error => window.dispatchEvent(new CustomEvent('casterror', {detail: error})))
        .finally(() => repainting.delete(key));
    }
    return true;
  }
  ctx.save();
  try {
    if (mirror) ctx.scale(-1, 1);
    const voice=performance.voiced?{level,form:performance.form||'Open'}:undefined;
    const track=performance.walk?.track;
    // An intake plate always fills its page. Restore the seated height on
    // stage while keeping the same floor and a comparable adult head size.
    const height=equipment(name)==='wheelchair'?345*.76:345;
    paint(ctx, name, -215, ground - height, 430, height, ms / 1000, poseFor(action, pose), level > .025,performance.rig,voice,
      track?{...track,unit:Math.min(345/537,430/(engine.actor(actors.get(name).id).w+342)),mirror}:undefined,performance.gaze,mirror||performance.reversed,performance.amount,performance.headResponse,performance.routed);
  } finally { ctx.restore(); }
  return true;
}

const pictures = new WeakMap();
const visible = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    const name = pictures.get(target);
    visible.unobserve(target);
    prepareActor(name).then(() => {
      if (!target.isConnected || pictures.get(target) !== name) return;
      const ctx = target.getContext('2d');
      ctx.clearRect(0, 0, target.width, target.height);
      paint(ctx, name, 0, 3, target.width, target.height - 6, 0, 'neutral', false);
    }).catch(error => { target.title = error.message; });
  }
});
export function portraitWhenVisible(canvas, name) {
  if (!isAnimated(name)) return false;
  if (pictures.get(canvas) !== name) {
    pictures.set(canvas, name);
    visible.observe(canvas);
  }
  return true;
}

export function wireMotion(dialog, notice) {
  const select = document.getElementById('animatedMovement');
  const facing=document.getElementById('animatedView'),help=document.getElementById('animatedViewNote');
  for(const [view,label]of Object.entries(engine.viewNames))facing.add(new Option(label,view));
  const expression = document.getElementById('animatedExpression');
  const tilt=document.getElementById('animatedTilt');
  const tiltLabel=document.getElementById('animatedTiltAngle');
  const level=document.getElementById('animatedLevel');
  function showTilt(){
    tiltLabel.textContent=tilt.value+'°';
    tilt.setAttribute('aria-valuetext',tilt.value+' degrees');
  }
  for(const name of window.RigFace.expressions)expression.add(new Option(name,name));
  const hands=[0,1].map(i=>document.getElementById('animatedHand'+i));
  const wrists=[0,1].map(i=>document.getElementById('animatedWrist'+i));
  const wristPanel=document.getElementById('animatedWrists');
  const seeHands=document.getElementById('animatedSeeHands');
  const toggle = document.getElementById('animatedPlay');
  const preview = document.getElementById('characterPreview');
  const zoom=document.getElementById('animatedZoom');
  const review=document.getElementById('animatedReview');
  const seek=document.getElementById('animatedSeek');
  const clock=document.getElementById('animatedClock');
  const replay=document.getElementById('animatedReplay');
  const ctx = preview.getContext('2d');
  const settings = document.getElementById('animatedSettings');
  const controls = dialog.querySelector('.characterControls');
  let serial = 0, frame = 0, playing = false, elapsed = 0, last = 0;
  let current;
  const eyes=wireEyes({refresh,jump(at){
    zoom.setAttribute('aria-pressed','false');zoom.textContent='Shoulder close-up';
    elapsed=at;play(false);
  }});
  function stop() { cancelAnimationFrame(frame); serial++; }
  function refresh() {
    if (!current || !dialog.open || !readyFor(current.person,current.rig?.view)) return;
    const pose=poseFor(select.value);
    const period=eyes.period||({cover:850,shoulder:12000,nod:2600})[pose]||8000;
    seek.max=String(eyes.period?period-1:period);
    const position=!eyes.period&&pose==='cover'?Math.min(period,elapsed):elapsed%period;
    if(eyes.period)elapsed=position;
    eyes.clock(position);
    seek.value=String(Math.round(position));
    const seconds=(position/1000).toFixed(2)+' s';
    clock.textContent=seconds;
    seek.setAttribute('aria-valuetext',seconds);
    ctx.clearRect(0, 0, preview.width, preview.height);
    let rect=[10,24,preview.width-20,preview.height-48];
    if(current.rig?.view&&(eyes.active||zoom.getAttribute('aria-pressed')==='true')){
      const id=actors.get(current.person).id,d=engine.actor(id);
      const camera=engine.viewCamera(id,current.rig.view,eyes.active?'face':'shoulders');
      const unit=Math.min(preview.width/camera.w,preview.height/camera.h),width=(d.w+344)*unit;
      rect=[preview.width/2-width/2-camera.x*unit,preview.height/2-(36+camera.y)*unit,width,537*unit]
    }else if(eyes.active){
      const d=engine.actor(actors.get(current.person).id);
      const [l,r]=window.RigFace.eyeBounds(d);
      const center=(l[0]+r[2])/2,line=(l[1]+r[3])/2,span=r[2]-l[0];
      const unit=preview.width/(span*1.96),width=(d.w+344)*unit;
      rect=[preview.width/2-width/2-(center-d.w/2)*unit,preview.height/2-(36+line+span*.12)*unit,width,537*unit];
    }else if(zoom.getAttribute('aria-pressed')==='true'){
      // The preview camera follows the original shoulder sockets. Moving a
      // hand or tilting the head must never change its scale or origin.
      const d=engine.actor(actors.get(current.person).id);
      const [l,r]=[d.arms.left.pivot,d.arms.right.pivot];
      const center=(l[0]+r[0])/2;
      const unit=Math.min(preview.height/Math.max(230,Math.max(l[1],r[1])+118),preview.width/(r[0]-l[0]+156));
      const width=(d.w+344)*unit;
      rect=[preview.width/2-width/2-(center-d.w/2)*unit,-26*unit,width,537*unit];
    }
    paint(ctx, current.person, ...rect,
      elapsed / 1000, pose, false,current.rig);
  }
  zoom.onclick=()=>{
    eyes.full();
    const close=zoom.getAttribute('aria-pressed')!=='true';
    zoom.setAttribute('aria-pressed',String(close));
    zoom.textContent=close?'Show full body':'Shoulder close-up';
    refresh();
  };
  function tick(now) {
    if (!dialog.open || !playing || !current) return;
    if (now - last >= 1000 / 24) {
      elapsed += Math.min(now - last, 100);
      last = now;
      refresh();
    }
    frame = requestAnimationFrame(tick);
  }
  function play(state) {
    cancelAnimationFrame(frame);
    playing = state;
    toggle.textContent = playing ? 'Pause preview' : 'Play preview';
    last = performance.now();
    if (playing) frame = requestAnimationFrame(tick);
    else refresh();
  }
  toggle.onclick = () => {
    if(!playing&&!eyes.period&&select.value==='Cover face'&&elapsed>=850)elapsed=0;
    play(!playing);
  };
  replay.onclick=()=>{elapsed=0;refresh();play(true)};
  seek.oninput=()=>{
    elapsed=seek.valueAsNumber;
    if(!eyes.period&&elapsed===Number(seek.max)&&select.value!=='Cover face')elapsed-=.001;
    play(false);
  };
  tilt.oninput=()=>{
    current.rig={...current.rig};
    if(tilt.valueAsNumber)current.rig.tilt=tilt.valueAsNumber;
    else delete current.rig.tilt;
    showTilt();
    refresh();
  };
  level.onclick=()=>{tilt.value='0';tilt.oninput()};
  expression.onchange=()=>{
    current.rig={...current.rig};
    if(expression.value==='Original')delete current.rig.expression;
    else current.rig.expression=expression.value;
    refresh();
  };
  seeHands.onclick=()=>{
    if(!current||!readyFor(current.person,current.rig?.view))return;
    play(false);
    const labels=[0,1].filter(i=>!hands[i].closest('label').hidden)
      .map(i=>document.getElementById('animatedHandSide'+i).textContent);
    engine.chooseHands(actors.get(current.person).id,hands,labels)
  };
  function showHands(){
    const view=current.rig?.view||'front',profile=view==='profile',mode=equipment(current.person);
    const drawable=view==='front'||engine.hasViewArms(actors.get(current.person)?.id,view);
    const nearOnly=profile&&!trip&&select.value!=='March in place';
    const hidden=mode==='forearm-crutches'||!drawable;
    hands[0].closest('.handPair').hidden=hidden;
    seeHands.hidden=hidden;
    wristPanel.hidden=hidden||!!mode;
    const values=[];
    for(const i of [0,1]){
      const hide=!!(hidden||nearOnly&&i),side=profile?['Near','Far'][i]:['Left','Right'][i];
      document.getElementById('animatedHandSide'+i).textContent=profile?side+' hand':'Preview '+side.toLowerCase();
      document.getElementById('animatedWristSide'+i).textContent=side;
      const angle=wrists[i].valueAsNumber;
      document.getElementById('animatedDegrees'+i).textContent=angle+'°';
      hands[i].closest('label').hidden=hide;
      wrists[i].closest('label').hidden=hide;
      if(!hide)values.push(angle)
    }
    document.getElementById('animatedWristSummary').textContent=values.some(Boolean)?values.join('° / ')+'°':'';
    document.getElementById('animatedSettingNote').textContent=hidden?'This view applies to the selected scene.':
      profile?(nearOnly?'The near hand is visible in profile.':'The far hand appears as the arm swings past the body.'):
      'These choices apply to this scene. Left and right refer to the preview.'
  }
  function adjustWrist(){
    const values=wrists.map(el=>el.valueAsNumber);
    current.rig={...current.rig};
    if(values.some(Boolean))current.rig.wrists=values;
    else delete current.rig.wrists;
    showHands();refresh()
  }
  for(const el of wrists)el.oninput=adjustWrist;
  document.getElementById('animatedWristReset').onclick=()=>{
    for(const el of wrists)if(!el.closest('label').hidden)el.value='0';
    adjustWrist()
  };
  for(const el of hands)el.onchange=()=>{
    const values=hands.map(h=>h.value);
    current.rig={...current.rig};
    if(values.some(v=>v!=='auto'))current.rig.hands=values;
    else delete current.rig.hands;
    refresh()
  };
  select.onchange = () => {
    current.gesture = select.value;
    elapsed = 0;
    showHands();
    refresh();
  };
  dialog.addEventListener('close', stop);
  let span,trip;
  facing.onchange=()=>{
    if(!current)return;
    const next=facing.value,rig={...current.rig};
    if(next==='front')delete rig.view;
    else rig.view=next;
    current.rig=rig;
    if(!choicesFor(current.person,next).includes(current.gesture)){
      current.frontMotion=current.gesture;current.gesture='Default';
    }else if(next==='front'&&current.frontMotion&&current.gesture==='Default'){
      current.gesture=current.frontMotion;delete current.frontMotion;
    }
    configure(current,span,trip,true)
  };
  function configure(draft,duration,traveling=false,keepTime=false) {
    const resume=playing;
    span=duration;trip=traveling;
    stop();
    const active = isAnimated(draft.person);
    review.hidden=!active;
    preview.width=active?560:280;
    preview.height=active?580:290;
    settings.hidden = !active;
    controls.classList.toggle('animated', active);
    current = active ? draft : undefined;
    if(!keepTime){zoom.setAttribute('aria-pressed','false');zoom.textContent='Shoulder close-up'}
    const view=draft.rig?.view||'front',turned=view!=='front',rear=view==='rear';
    facing.value=view;facing.disabled=false;
    help.hidden=!turned&&!trip;
    help.textContent=trip&&!equipment(draft.person)?'The walk keeps its start, destination and timing in every view. Preview the route on stage.':
      engine.hasViewArms(actors.get(draft.person)?.id,view)?'Choose a gesture or March in place. Use Walk to on stage to set the route.':
      rear?'The back view shows head movement. Choose Front to use the arm and walk controls.':
      'The actor faces a partner or the middle of the stage. Use Front for arm gestures and walking.';
    expression.closest('label').hidden=rear;
    eyes.load(current,rear?undefined:actors.get(draft.person)?.id,duration);
    if (!active) return;
    const version = serial;
    const choices=choicesFor(draft.person,view);
    const mode=equipment(draft.person);
    select.replaceChildren(...choices.map(name=>new Option(name==='Default'?(mode==='forearm-crutches'?'Listen and respond':'Automatic'):name,name)));
    const note=document.getElementById('equipmentNote');
    note.hidden=!mode;
    note.textContent=mode==='wheelchair'?'The chair stays at the stage mark. Feet stay on the footplates.':'Both hands stay on the crutches. The head and face can move.';
    select.value = choices.includes(draft.gesture) ? draft.gesture : 'Default';
    expression.value=draft.rig?.expression||'Original';
    tilt.value=String(draft.rig?.tilt||0);
    showTilt();
    const available=['auto','original',...engine.gestures(actors.get(draft.person).id)];
    hands.forEach((el,i)=>{
      el.replaceChildren(...available.map(key=>new Option(engine.handLabel(actors.get(draft.person).id,key,handNames[key]),key)));
      const key=draft.rig?.hands?.[i];el.value=available.includes(key)?key:'auto';
      el.disabled=available.length<3;
      wrists[i].value=String(draft.rig?.wrists?.[i]||0);
    });
    if(!keepTime)wristPanel.open=false;
    showHands();
    ctx.clearRect(0, 0, preview.width, preview.height);
    if(!keepTime)elapsed=0;
    toggle.disabled = seek.disabled = replay.disabled = seeHands.disabled = true;
    prepareActor(draft.person,view).then(() => {
      if (version !== serial || !dialog.open) return;
      toggle.disabled = seek.disabled = replay.disabled = seeHands.disabled = false;
      refresh();
      play(keepTime?resume:!matchMedia('(prefers-reduced-motion: reduce)').matches);
    }).catch(error => { if (version === serial) notice.textContent = error.message; });
  }
  return configure
}

export function setupExample(button) {
  portraitWhenVisible(button.querySelector('canvas'), hero);portraitWhenVisible(document.querySelector('#peopleExample canvas'),'Woman in teal');
  document.getElementById('animatedCount').textContent = actors.size;
  const filter = document.getElementById('animatedFilter');
  filter.textContent = animatedCollection + ' (' + actors.size + ')';
}

export function animatedExample(project) {
  // Reuse the bundled example's recorded takes, captions and edits. No audio
  // generation, remote assets or new file format is needed for this sample.
  project.title = 'Active listening';
  project.castList = [{person: hero, look: {name: 'Maya'}}];
  if (partner) project.castList.push({person: partner, look: {name: 'Eli'}});
  for (const [i, card] of project.cards.entries()) {
    card.host = hero;
    card.hostLook = {name: 'Maya'};
    card.hostGesture = ['Default', 'At rest', 'Present'][i] || 'Default';
    if (card.guest && partner) {
      card.guest = partner;
      card.guestLook = {name: 'Eli'};
      card.guestGesture = i === 1 ? 'Present' : 'At rest';
    }
    if (i === 0) {
      card.place = 'Studio';
      card.blocking = {host: 7, guest: 5, desk: 4, shot: 'Wide', focus: 'speaker',
        showDesk: false, showArt: false, props: []};
      delete card.overlay;
      delete card.intervals;
      card.visualDescription = 'Maya, a blue puppet with a yellow scarf, waves and points as she introduces active listening.';
    } else {
      // Keep the pair visible throughout the recorded dialogue. Their gestures
      // carry the example, so the original demo's full-frame quote and cutaways go.
      for (const key of ['cameras','overlay','intervals','motionClip','bookmarks','hostIn','guestIn','guestOut']) {
        delete card[key];
      }
      card.place = 'Cafe';
      card.hold = i === 1 ? 1000 : 0;
      card.blocking = {host: 6, guest: 8, desk: 4, shot: 'Wide', focus: 'speaker',
        showDesk: false, showArt: false, props: i === 1 ? card.blocking.props.slice(0,1) : project.cards[1].blocking.props.map(p=>({...p}))};
      card.visualDescription = i === 1
        ? 'Eli gestures beside a clock while Maya listens.'
        : 'Maya opens her arms and checks what she heard. Eli listens.';
    }
  }
}

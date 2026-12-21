import {responses,forLayout,eventAt} from './directing.js';
import {defaults,shots} from './blocking.js';
import {cameraTools} from './camera.js';

const hint={
  'Push to speaker':'Start wide and move in on the selected person.',
  'Reveal both':'Start on one person and ease out to show the pair.',
  'Pan to listener':'Start on the speaker and settle on the other person.',
  'Pan to speaker':'Start on the listener and move back to the speaker.',
  'Follow dialogue':'Follow the speaking turns set in Speech and lip sync.'
};

export function actingTools({card,s,api,names,duo,speaker,node,button,select,move,change,open,onOpen}){
  const box=node('section');box.id='dialogueDirection';
  box.setAttribute('aria-label',duo?'Dialogue and camera':'Camera');
  const row=node('div');row.className='directionHeading';
  const replay=button('Replay scene',()=>document.getElementById('replayScene').click());
  replay.type='button';replay.id='directionReplay';
  row.append(node('strong',duo?'Dialogue & camera':'Camera'),replay);
  box.append(row);
  if(duo){
    const speaking=card.turns?.length;
    box.append(select('Speaker',names.slice(0,2),speaker==='Right'?names[1]:names[0],v=>change('speaker',v===names[0]?'Left':'Right')));
    if(speaking||s.shot==='Follow dialogue')box.append(button('Edit speaking turns',()=>document.getElementById('editSpeech').click()));
    box.append(select('Listener response',responses,card.interaction||responses[0],v=>api.edit(c=>{
      c.blocking??=defaults();
      if(v===responses[0]){delete c.interaction;delete c.reactionWord}
      else c.interaction=v;
    })));
    if(card.interaction){
      const words=card.text.trim().split(/\s+/);
      const choices=['Automatic',...words.map((w,i)=>(i+1)+' · '+w)];
      const index=card.reactionWord;
      const pick=select('React on',choices,choices[index+1]||choices[0],v=>api.edit(c=>{
        const pos=choices.indexOf(v)-1;
        if(pos<0)delete c.reactionWord;
        else c.reactionWord=pos;
      }));
      box.append(pick);
      const at=eventAt(card,index);
      if(at!==undefined){
        box.append(button('Preview at '+(at/1000).toFixed(2)+' s',()=>{
          api.seek(Math.min(at+190,(card.ms||2200)-25));
        }));
      }else box.append(node('p',speaking?'The listener reacts once per speaking turn.':'Pick a word to time the reaction, or let the listener respond near the end of the line.'));
    }
  }
  box.append(select(card.cameras?.length?'Starting shot':'Camera',forLayout(shots,duo,s.shot),s.shot,v=>move('shot',v)));
  if(hint[s.shot])box.append(node('p',hint[s.shot]));
  if(duo){
    const names2=['Speaker',...names.slice(0,2)];
    box.append(select('Follow',names2,names2[['speaker','host','guest'].indexOf(s.focus)],v=>move('focus',['speaker','host','guest'][names2.indexOf(v)])));
  }
  const panel=node('details');panel.open=open;
  panel.ontoggle=()=>{if(panel.isConnected)onOpen(panel.open)};
  panel.append(node('summary','Camera changes'+(card.cameras?.length?' ('+card.cameras.length+')':'')));
  cameraTools(panel,card,api,names,duo,node,button,select,defaults);
  box.append(panel);
  return box;
}

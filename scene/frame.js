// Project and scene titles stay editable. A presenter at a side mark leaves
// the opposite half for text. Use a compact title for tighter camera shots.
import {visible} from './intervals.js';
import {resolveCamera} from './camera.js';

export function fullFrame(card,d){
  return !!card.background?.fullFrame && (d.layout==='Workplace dialogue'||d.layout==='Definition');
}

function fit(ctx,text,width,maxLines,start,weight){
  const words=text.trim().split(/\s+/);
  for(let size=start;size>=12;size--){
    ctx.font=weight+' '+size+'px "Segoe UI",sans-serif';
    const lines=[];
    let line='';
    for(const word of words){
      const next=line?line+' '+word:word;
      if(line&&ctx.measureText(next).width>width){lines.push(line);line=word}
      else line=next;
    }
    lines.push(line);
    if(lines.length<=maxLines&&lines.every(s=>ctx.measureText(s).width<=width)){
      for(let i=lines.length-1;i>0;i--){
        const prev=lines[i-1].split(' ');
        while(prev.length>1){
          const proposal=prev.at(-1)+' '+lines[i];
          if(ctx.measureText(proposal).width>=ctx.measureText(prev.join(' ')).width)break;
          prev.pop();lines[i-1]=prev.join(' ');lines[i]=proposal;
        }
      }
      return {size,lines};
    }
  }
  return {size:12,lines:[text]};
}

export function sceneTitle(c,p,card,d,h,t,still,prompt){
  const heading=prompt||card.heading.trim();
  if(!prompt&&(!card.background.title||!heading||!visible(card,'heading',t)))return;
  const s=card.blocking,side=s?.host%3;
  const large=h<700&&d.layout==='Definition'&&s&&!s.hostTrip&&side!==1&&
    resolveCamera(card,t).s.shot==='Wide';
  const elapsed=prompt?t-card.ms:t;
  const ease=still?1:1-Math.pow(1-Math.min(elapsed/520,1),3);
  c.save();
  c.textAlign='left';c.textBaseline='middle';
  if(large){
    const onLeft=side===2;
    const shade=c.createLinearGradient(onLeft?0:960,0,onLeft?680:280,0);
    shade.addColorStop(0,'rgba(9,30,46,.97)');
    shade.addColorStop(.55,'rgba(9,30,46,.86)');
    shade.addColorStop(.78,'rgba(9,30,46,.55)');
    shade.addColorStop(1,'rgba(9,30,46,0)');
    c.fillStyle=shade;c.fillRect(0,0,960,h);
    const x=(onLeft?60:491)+(onLeft?-1:1)*15*(1-ease);
    const {size,lines}=fit(c,heading,410,4,62,750);
    const gap=size*1.07;
    const y=h*.48-gap*lines.length/2;
    c.fillStyle='#ffd080';
    c.fillRect(x,y-38,12+32*ease,4);
    c.font='bold 15px "Segoe UI",sans-serif';
    c.letterSpacing='2px';
    c.fillText(prompt?'YOUR TURN':p.title.toUpperCase(),x+57,y-36,348);
    c.letterSpacing='0px';
    c.fillStyle='#fff9ee';
    c.font='750 '+size+'px "Segoe UI",sans-serif';
    lines.forEach((line,i)=>c.fillText(line,x,y+gap*(i+.42),410));
    if(prompt&&!still){
      c.fillStyle='#ffd080';
      c.fillRect(x,y+gap*lines.length+24,215*(1-elapsed/card.hold),4);
    }
  }else{
    const tall=h>700;
    const {size,lines}=fit(c,heading,tall?815:430,2,tall?44:24,700);
    const span=Math.min(tall?815:430,Math.max(...lines.map(row=>c.measureText(row).width)));
    const y=(tall?42:25)-7*(1-ease),x=tall?45:30,pad=tall?27:16;
    const height=lines.length*size*1.16+pad*1.5;
    c.fillStyle='rgba(9,30,46,.93)';
    c.beginPath();c.roundRect(x,y,span+pad*2.5,height,8);c.fill();
    c.fillStyle='#ffd080';c.fillRect(x+pad*.7,y+pad*.7,4,height-1.4*pad);
    c.fillStyle='#fff9ee';
    lines.forEach((line,i)=>c.fillText(line,x+pad*1.5,y+pad*.75+(i+.48)*size*1.16,span));
  }
  c.restore();
}

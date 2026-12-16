import {board,caption,label,type Paint} from "./render.js";
import {groups,timing,type Icon,type Project} from "./lesson.js";

const ink="#10283d";
export const pictures=new Map<string,HTMLImageElement>();
export async function pictureReady(data:string) {
  if(pictures.has(data))return;
  if(data.length>550000||!data.startsWith("data:image/png;base64,iVBORw0KGgo"))throw Error("Use a valid PNG picture.");
  const head=atob(data.slice(22,54));
  const dim=(offset:number)=>Array.from(head.slice(offset,offset+4)).reduce((n,c)=>n*256+c.charCodeAt(0),0);
  if(dim(16)>480||dim(20)>480)throw Error("Picture is too large.");
  const image=new Image();image.src=data;await image.decode();pictures.set(data,image);
}
const strokes:Record<Icon,string>={
 Presenter:"M-48 -28a25 25 0 1 0 .1 0 M-89 67V38Q-89 8 -58 8H-39L5 30L55 -6 M-16 67V33 M3 -63H81V17H55 M25 -39H61",
 Conversation:"M-58 -2a18 18 0 1 0 .1 0 M-91 59V42Q-91 12 -58 12Q-25 12 -25 42V59 M58 -2a18 18 0 1 0 .1 0 M25 59V42Q25 12 58 12Q91 12 91 42V59 M-40 -76H40V-37H8L-12 -17V-37H-40Z",
 Arrow:"M-87 43 Q-10 -74 74 -14 M30 -24L74 -14L58 -56",
 Speech:"M-78 -52 Q-78 -68 -62 -68 H62 Q78 -68 78 -52 V25 Q78 41 62 41 H-10 L-49 74 L-43 41 H-62 Q-78 41 -78 25 Z M-43 -30 H43 M-43 1 H18",
 Listen:"M-77 -11 V11 M-52 -35 V35 M-26 -67 V67 M0 -21 V21 M26 -46 V46 M52 -30 V30 M77 -8 V8",
 Clock:"M0 -77 A77 77 0 1 1 -0.1 -77 Z M0 -43 V3 L38 24",
 Check:"M0 -78 A78 78 0 1 1 -0.1 -78 Z M-39 -3 L-10 26 L42 -29",
 Question:"M-43 -35 C-43 -92 44 -92 44 -35 C44 0 0 -4 0 30 M0 64 L0 68",
 Steps:"M-84 58 H-27 V8 H26 V-43 H84 M-71 -2 L-13 -60 M-45 -60 H-13 V-28",
 Compare:"M-73 -36 H73 L36 -69 M73 -36 L36 -3 M73 36 H-73 L-36 3 M-73 36 L-36 69",
 Text:"M-62 -67 H62 V67 H-62 Z M-34 -32 H34 M-34 0 H34 M-34 32 H10"
};
function line(c:CanvasRenderingContext2D,d:string,color:string,w:number) {
  c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d));
}
export function story(p:Project):Paint{
  const times=timing(p);
  const shapes=p.cards.map(card=>{
    const el=document.createElementNS("http://www.w3.org/2000/svg","path");
    el.setAttribute("d",strokes[card.art]);
    return {length:el.getTotalLength(),path:new Path2D(strokes[card.art])};
  });
  const dark=p.style!=="Paper",chalk=p.style==="Chalk";
  const foreground=dark?"#fff9ed":ink;
  const bg=chalk?"#133d39":"#102037";
  return (c,ms,show)=>{
    const i=Math.max(0,times.findLastIndex(t=>Math.round(ms)>=Math.round(t)));
    const card=p.cards[i]; if(!card)return;
    const t=Math.max(0,ms-times[i]),shape=shapes[i];
    const accent=["#77efba","#ffc85d","#a9caff","#ffad92"][i%4];
    board(c);
    const ratio=c.canvas.width/c.canvas.height;
    const height=960/ratio;
    c.setTransform(c.canvas.width/960,0,0,c.canvas.width/960,0,0);
    c.fillStyle=dark?bg:"#fffcf3";c.fillRect(0,0,960,height);
    const narrow=ratio<1.5,portrait=ratio<1;
    c.save();
    if(p.motion==="zoom"){const z=1+.055*Math.min(t/(card.ms||1),1);c.translate(480,height/2);c.scale(z,z);c.translate(-480,-height/2)}
    if(p.fade&&p.motion!=="still")c.globalAlpha=Math.min(1,t/170);
    const shift=Math.max(0,Math.min((card.ms||1000)-300,(card.marks?.[card.anchor||0]||0)+(card.shift||0)));
    const phase=p.motion==="still"?10000:Math.max(0,t-shift-(card.layer==="words"?330:0));

    c.fillStyle=dark?"#335165":"#dae6df"; c.fillRect(56,76,848,4);
    c.fillStyle=dark?"#48e999":"#08755c";c.fillRect(56,76,848*(i+1)/p.cards.length,4);
    c.textAlign="left";label(c,p.title,56,42,25,715,foreground);
    c.textAlign="right";label(c,(i+1)+" / "+p.cards.length,904,42,21,100,foreground);
    c.textAlign="center";
    c.save();c.translate(narrow?480:210,portrait?480:narrow?280:250);if(portrait)c.scale(2,2);
    const enter=Math.min(1,phase/480);
    c.scale(.89+.11*enter,.89+.11*enter);
    c.beginPath();c.arc(0,0,124,0,Math.PI*2);c.fillStyle=chalk?"#254f4c":accent;c.fill();
    c.lineWidth=4;c.strokeStyle=foreground;c.stroke();
    const drawn=Math.min(1,(phase+120)/Math.min(1050,(card.ms||2000)*.65));
    c.setLineDash([shape.length*drawn,shape.length+1]);c.strokeStyle=chalk?"#fcf9ea":ink;c.lineWidth=10;if(card.image&&pictures.has(card.image)){
      const im=pictures.get(card.image)!;
      c.save();c.beginPath();c.arc(0,0,122,0,Math.PI*2);c.clip();
      c.beginPath();c.rect(-124,-124,248*drawn,248);c.clip();
      const scale=237/Math.max(im.width,im.height),w=im.width*scale,h=im.height*scale;
      c.drawImage(im,-w/2,-h/2,w,h);c.restore();
    }else{c.stroke(shape.path);}
    c.restore();
    const lines=groups(card.heading,21,4);
    const small=lines.length>2;
    const gap=small?48:61;
    c.textAlign=narrow?"center":"left";
    if(narrow){c.save();c.translate(480,portrait?1040:570);if(portrait)c.scale(1.48,1.48);c.translate(-480,-244);}
    lines.forEach((txt,j)=>{
      const f=Math.min(1,Math.max(0,((p.motion==="still"?10000:t)-j*110-(card.layer==="picture"?150:0))/260));
      c.globalAlpha=.34+.66*f;
      label(c,txt,(narrow?480:390)+15*(1-f),244+gap*(j-(lines.length-1)/2),small?41:51,515,foreground);
    });
    c.globalAlpha=1;c.textAlign="center";
    if(narrow)c.restore();
    const end=392+190*Math.min(1,Math.max(0,(phase-280)/600));
    if(!narrow)line(c,"M392 "+(273+gap*(lines.length-1)/2)+" L"+end+" "+(273+gap*(lines.length-1)/2),dark?accent:"#16b278",7);
    c.restore();
    c.textAlign="center";
    c.save();c.translate(0,height-540);
    if(card.credit&&card.image)label(c,card.credit,480,398,16,720,foreground);
    const cue=p.captions.find(s=>ms>=s.start&&ms<s.end);
    if(show&&cue)caption(c,cue.text.split("\n"));
    c.restore();
  };
}

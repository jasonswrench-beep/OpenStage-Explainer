import {illustrate} from "./illustrate.js";
import {caption,label,type Paint} from "./render.js";
import {timing,type Project} from "./lesson.js";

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
// Fit complete words to the available width. Use the same measurements in the
// desktop preview and video export, including the square and portrait layouts.
export function wrapTitle(text:string,measure:(s:string)=>number,width:number){
 const words=text.trim().split(/\s+/);
 const lines:string[]=[];
 let row="";
 for(const word of words){
   const next=row?row+" "+word:word;
   if(row&&measure(next)>width){lines.push(row);row=word}
   else row=next;
 }
 lines.push(row);
 for(let k=lines.length-1;k>0;k--){
   const a=lines[k-1].split(" ");
   while(a.length>1){
     const next=a[a.length-1]+" "+lines[k];
     if(measure(next)>width||measure(next)>=measure(lines[k-1]))break;
     lines[k]=next;a.pop();lines[k-1]=a.join(" ");
   }
 }
 return lines;
}
export function story(p:Project,poster=()=>false):Paint{
 const times=timing(p);
 const dark=p.style!=="Paper",chalk=p.style==="Chalk",fg=dark?"#fff9ed":ink;
 const hues=["#70ebbb","#ffce65","#9ccaff","#ffae94"];
 const cache=new Map<number,{size:number;lines:string[];width:number}>();
 return (c,ms,show)=>{
  const i=Math.max(0,times.findLastIndex(t=>Math.round(ms)>=Math.round(t)));
  const card=p.cards[i];if(!card)return;
  const t=Math.max(0,ms-times[i]),still=p.motion==="still"||(t<1&&poster());
  const height=960*c.canvas.height/c.canvas.width,stack=height>700,tall=height>1000;
  const accent=hues[i%4],green=dark?accent:"#066b55";
  const right=!stack&&(["Presenter","Speech","Listen"].includes(card.art)?false:i%2===1);
  const x=stack?480:right?718:239,y=tall?525:stack?285:241;
  const scale=tall?2.65:stack?1.48:1.23;
  c.save();
  c.setTransform(c.canvas.width/960,0,0,c.canvas.width/960,0,0);
  c.lineCap="round";c.lineJoin="round";c.textBaseline="middle";
  c.fillStyle=chalk?"#123f39":dark?"#102037":"#fffcf5";c.fillRect(0,0,960,height);
  c.save();
  c.globalAlpha=dark?.14:.19;c.fillStyle=dark?"#bedcd2":"#99aa98";
  for(let a=16;a<960;a+=29)for(let b=19;b<height;b+=29)c.fillRect(a,b,2,2);
  c.restore();
  c.fillStyle=green;c.beginPath();c.roundRect(51,35,12,27,5);c.fill();
  c.textAlign="left";label(c,p.title,78,47,stack?29:23,670,fg);
  c.textAlign="right";label(c,(i+1)+" / "+p.cards.length,905,48,22,116,fg);
  c.save();
  if(!still&&p.fade)c.globalAlpha=Math.min(1,t/180);
  const duration=card.ms||2200;
  const shift=Math.max(0,Math.min(duration-300,(card.marks?.[card.anchor||0]||0)+(card.shift||0)+(card.layer==="words"?330:0)));
  const phase=still?1:Math.min(1,Math.max(0,(t-shift)/Math.min(1450,(duration-shift)*.65)));
  c.save();c.translate(x,y);
  const zoom=p.motion==="zoom"&&!still?1+.052*Math.min(t/duration,1):1;
  c.scale(scale*zoom,scale*zoom);
  c.fillStyle=accent;c.save();c.globalAlpha*=dark?.84:.43;
  c.beginPath();c.ellipse(0,0,146,111,i%2?.32:-.32,0,2*Math.PI);c.fill();
  c.restore();
  c.fillStyle=dark?"#ffffff40":"#16385c1c";
  c.beginPath();c.ellipse(0,102,114,8,0,0,Math.PI*2);c.fill();
  c.strokeStyle=green;c.lineWidth=3.5;
  c.stroke(new Path2D("M-139 -81h20M-129 -91v20M126 78h13M132 72v13"));
  const im=card.image?pictures.get(card.image):undefined;
  if(im){
    const f=Math.min(298/im.width,228/im.height),w=im.width*f,h=im.height*f;
    c.beginPath();c.rect(-w/2,-h/2,w*phase,h);c.clip();c.drawImage(im,-w/2,-h/2,w,h);
  }else{
    c.translate(-150,-125);illustrate(c,card.art,phase,still?0:Math.min(t,card.speechMs||duration));
  }
  c.restore();
  c.textAlign=stack?"center":"left";
  const left=stack?480:right?58:452,center=tall?1105:stack?627:235;
  const width=stack?842:447;
  let layout=cache.get(i);
  if(!layout||layout.width!==width){
    let size=tall?94:stack?76:63,lines:string[];
    do{
      c.font="700 "+size+"px Segoe UI, sans-serif";
      lines=wrapTitle(card.heading,s=>c.measureText(s).width,width);
      if(lines.length*size*1.12<=(tall?394:stack?245:232)&&lines.every(l=>c.measureText(l).width<=width))break;
      size-=2;
    }while(size>22);
    layout={size,lines,width};cache.set(i,layout);
  }
  const {size,lines}=layout,gap=size*1.12;
  lines.forEach((s,j)=>{
   const f=still?1:Math.max(0,Math.min(1,(t-j*95-(card.layer==="picture"?145:0))/230));
   c.save();c.globalAlpha*=.43+.57*f;
   label(c,s,left,center+gap*(j-(lines.length-1)/2)+11*(1-f),size,width,fg);
   c.restore();
  });
  c.translate(stack?389:left,center+lines.length*gap/2+20);
  c.scale(.35+.65*phase,1);c.strokeStyle=dark?accent:"#14b989";c.lineWidth=9;
  c.stroke(new Path2D("M2 0Q82 -9 177 -3"));
  c.restore();
  c.textAlign="center";c.translate(0,height-540);
  if(card.credit&&im)label(c,card.credit,480,401,16,720,fg);
  const cue=p.captions.find(s=>ms>=s.start&&ms<s.end);
  if(show&&cue){
    if(tall){c.translate(0,-30)}
    caption(c,cue.text.split("\n"));
  }
  c.fillStyle=dark?"#ffffff33":"#172d421c";c.fillRect(0,533,960,7);
  c.fillStyle=green;c.fillRect(0,533,960*(i+1)/p.cards.length,7);
  c.restore();
 };
}

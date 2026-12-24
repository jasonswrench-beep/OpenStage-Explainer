// WebKit encodes a canvas in video range (16 to 235) but passes on the canvas's own
// "full range" label, so players would show the movie dim. The encoder's stream says
// which it is: with no range written there, H.264 means video range.
export function fullRange(description){
  const bytes=new Uint8Array(description.buffer??description,description.byteOffset??0,description.byteLength);
  const size=bytes[6]<<8|bytes[7],set=[];
  for(let i=8;i<8+size;i++)if(!(bytes[i]===3&&bytes[i-1]===0&&bytes[i-2]===0))set.push(bytes[i]);
  // Only the simple profiles, which are what WebKit makes here. Anything else keeps its label.
  if(![66,77,88].includes(set[1])||(set[0]&31)!==7)return undefined;
  let at=32;
  const bit=()=>{if(at>=set.length*8)throw Error("Incomplete video description.");const b=set[at>>3]>>7-(at&7)&1;at++;return b};
  const bits=n=>{let v=0;while(n--)v=v*2+bit();return v};
  const number=()=>{let n=0;while(!bit())n++;return 2**n-1+bits(n)};
  number();number();
  const order=number();
  if(order===0)number();
  else if(order===1){bit();number();number();for(let n=number();n>0;n--)number()}
  number();bit();number();number();
  if(!bit())bit();
  bit();
  if(bit())for(let i=0;i<4;i++)number();
  if(!bit())return false;
  if(bit()&&bits(8)===255)bits(32);
  if(bit())bit();
  return bit()?(bits(3),bit()===1):false;
}
export function labelRange(packet,meta){
  const config=meta?.decoderConfig;
  if(!config?.description||!config.colorSpace)return;
  const range=fullRange(config.description);
  if(range!==undefined)config.colorSpace={primaries:config.colorSpace.primaries,transfer:config.colorSpace.transfer,matrix:config.colorSpace.matrix,fullRange:range};
}

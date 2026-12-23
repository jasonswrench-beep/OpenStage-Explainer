export const previewLine="Welcome to campus! Let's start at the library.";
export const kokoro=id=>id?.startsWith("avatar:")===true;
export function preferredReader(rows){
  return rows.find(([id])=>id==="avatar:af_heart")
    ??rows.find(([id])=>kokoro(id))
    ??rows.find(([, ,lang])=>lang==="en-US")
    ??rows[0];
}
export function readerLabel([id,name,lang]){
  return kokoro(id)?name+" · Kokoro "+(lang==="en-GB"?"UK":"US")
    :name.replace(/^Microsoft /,"")+(lang?" · "+lang:"");
}
export function readerGroups(rows){
  const groups=new Map();
  for(const row of rows){
    const [id,,lang]=row;
    const label=kokoro(id)?"Kokoro · "+(lang==="en-GB"?"British English":"American English")
      :id==="silent"?"Timing":"System voices";
    if(!groups.has(label))groups.set(label,[]);
    groups.get(label).push(row);
  }
  return groups;
}

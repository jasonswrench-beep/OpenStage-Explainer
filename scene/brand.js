const colors=['primary','accent','ink','paper'];
export const brandDefaults={name:'OpenStage',primary:'#08735c',accent:'#ffbd47',ink:'#10283d',paper:'#fffdf5'};

export function validBrand(value){
 return value===undefined||!!value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).every(k=>k==='name'||k==='logoId'||colors.includes(k))&&
  (value.name===undefined||typeof value.name==='string'&&value.name.length<=36)&&
  (value.logoId===undefined||typeof value.logoId==='string'&&/^[a-f0-9]{16}$/.test(value.logoId))&&
  colors.every(k=>value[k]===undefined||typeof value[k]==='string'&&/^#[0-9a-f]{6}$/i.test(value[k]))
}

export function brand(project){return {...brandDefaults,...project.brand}}

function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function luminance(hex){return rgb(hex).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)}
export function contrast(a,b){const [light,dark]=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (light+.05)/(dark+.05)}
export function brandIssues(value){
 const b={...brandDefaults,...value},out=[];
 if(contrast(b.ink,b.paper)<4.5)out.push('Text and background need at least 4.5:1 contrast.');
 if(contrast(b.primary,b.paper)<3)out.push('Primary color needs at least 3:1 contrast with the background.');
 return out
}

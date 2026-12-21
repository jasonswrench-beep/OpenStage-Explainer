import {drawAnimated} from "./animated.js";
import {classicActor} from './classicActor.js';
import {styledActor} from './characterArt.js';
import {paintKitRoom} from './kitRooms.js';
import {styledSet} from './styledSets.js';
import {haircuts} from "./look.js";
import {backscene} from "./scenery.js";
import { people } from "./design.js";
import {characterProfile,defaultCostume} from "./characterCatalog.js";
const ink = "#192b45", white = "#fffcf4", gold = "#ffbd47", leaf = "#108571", red = "#f67559", blue = "#668fe0";
const swatches = [gold, leaf, red, blue, white];
function draw(c) {
    function path(d, fill, stroke = "", width = 2) {
        const p = new Path2D(d);
        if (fill) {
            c.fillStyle = fill;
            c.fill(p);
        }
        if (stroke) {
            c.strokeStyle = stroke;
            c.lineWidth = width;
            c.stroke(p);
        }
    }
    function box(x, y, w, h, r, color) {
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.fill();
    }
    function dot(x, y, r, color, h = r) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
        c.fill();
    }
    return { path, box, dot };
}
// The 400 by 276 set is also the clipping boundary for the foreground actors.

export function campus(c,w,h){
  const room = window.openStageCampus;
  const scale = Math.max(w/room.naturalWidth, h/room.naturalHeight);
  const sw=w/scale, sh=h/scale;
  c.save();
  c.imageSmoothingEnabled=true;
  c.imageSmoothingQuality='high';
  c.drawImage(room,(room.naturalWidth-sw)/2,(room.naturalHeight-sh)/2,sw,sh,0,0,w,h);
  c.restore();
}
export function set(c, place,stretch=1,style) {
  if(place==='Campus classroom')return campus(c,400,276);
    const { path, box, dot } = draw(c);
    if(paintKitRoom(place,{path,box,dot},style)||styledSet(place,{path,box,dot},style)||backscene(place,{path,box,dot},stretch))return;
    const books = (x, y, n) => {
        for (let i = 0; i < n; i++) {
            const h = 23 + ((i * 19) % 17);
            box(x + 10 * i, y - h, 9, h, 1, swatches[i % 5]);
            box(x + 10 * i + 1, y - h + 6, 7, 2, 0, white);
        }
    };
    const window = (x) => {
        box(x, 18, 134, 135, 5, white);
        box(x + 7, 25, 120, 120, 2, "#92d7ed");
        dot(x + 95, 55, 18, "#fff1ad");
        path("M" + (x + 7) + " 140v-43h26v-26h18v32h22v-12h24v17h23v32Z", "#69a8c6");
        box(x + 62, 20, 6, 129, 0, white);
        box(x + 3, 80, 127, 6, 0, white);
    };
    box(0, 0, 400, 276, 0, "#ffe3b9");
    box(0, 195, 400, 84, 0, "#e9a477");
    switch (place) {
        case "Garden":
            box(0, 0, 400, 276, 0, "#afe6ef");
            dot(220, 50, 30, "#ffdb6e");
            dot(86, 54, 42, white, 10);
            dot(87, 43, 24, white, 16);
            path("M0 157Q100 85 230 154T400 108V276H0Z", "#66be99");
            path("M0 193Q179 208 400 117V276H0Z", "#bbdb78");
            for (const x of [24, 352, 393]) {
                box(x - 4, 95, 9, 121, 4, "#916644");
                dot(x, 91, 36, "#148477", 65);
                dot(x - 10, 86, 16, "#3da676", 46);
            }
            for (let i = 0; i < 25; i++)
                dot(i * 17, 218 + i % 5 * 11, 5, swatches[i % 3]);
            break;
        case "Laboratory":
            box(0, 0, 400, 276, 0, "#c1e7eb");
            for (let i = 0; i < 10; i++)
                box(40 * i, 0, 2, 185, 0, "#daeff2");
            for (let i = 0; i < 5; i++)
                box(0, 40 * i, 400, 2, 0, "#daeff2");
            for (const x of [18, 72, 304, 349]) {
                c.save();
                c.translate(x, 27);
                path("M10 0H24M12 0V19L0 43Q-3 50 5 50H30Q37 50 34 43L22 19V0", white, "#528091", 3);
                path("M9 30L3 46H31L24 30Z", x % 3 ? red : leaf);
                dot(14, 37, 3, white);
                c.restore();
            }
            box(0, 80, 400, 7, 0, "#6996aa");
            box(0, 186, 400, 11, 0, "#6996aa");
            box(0, 197, 400, 80, 0, "#8eb8ca");
            break;
        case "Office":
            box(0, 0, 400, 276, 0, "#cac7ef");
            window(14);
            window(252);
            box(0, 194, 400, 82, 0, "#8f8bc7");
            box(0, 182, 400, 12, 0, "#fff2d5");
            break;
        case "Studio":
            box(0, 0, 400, 276, 0, "#544891");
            for (let i = 0; i < 19; i++)
                box(22 * i, 0, 7, 276, 0, "#6456a2");
            for (const x of [72, 328]) {
                path("M" + x + " 0v28", "", ink, 4);
                dot(x, 48, 15, "#fff2be");
                path("M" + (x - 30) + " 47q30-55 60 0Z", gold);
            }
            box(152, 12, 96, 9, 5, "#ef86ad");
            break;
        case "Library":
            box(0, 0, 400, 276, 0, "#b4734f");
            for (let i = 0; i < 4; i++) {
                box(0, i * 58 + 8, 400, 47, 0, "#7b493d");
                books(4, i * 58 + 55, 40);
                box(0, i * 58 + 55, 400, 9, 0, "#eeb982");
            }
            for (const x of [0, 128, 263, 392])
                box(x, 0, 8, 235, 0, "#efb37e");
            break;
        default:
            box(90, 19, 288, 168, 7, "#ba7d48");
            box(97, 26, 274, 154, 4, "#23605a");
            box(282, 171, 33, 5, 1, white);
            box(9, 40, 72, 72, 7, white);
            dot(45, 76, 28, white);
            path("M45 55V76L60 81", "", ink, 4);
            dot(45, 76, 4, red);
            books(8, 194, 7);
    }
}
const cast = [
    ["#ae5f3d", "#31223a", "#f6a232", "#ffe397"],
    ["#ffbc89", "#683b33", "#1c7285", "#69d6c6"],
    ["#df9267", "#743e85", "#cd5371", "#ffc2bc"],
    ["#79422f", "#251f30", "#5478cb", "#acc8ff"],
    ["#e8a073", "#192940", "#0c8d74", "#7edeb5"],
    ["#f3b68f", "#e0e0ed", "#a44339", "#fdb678"],
    ["#754330","#222436","#bc5948","#ffd7a9"],
    ["#ffd4a4","#231b2e","#5b4ea7","#dac7ff"],
    ["#c68559","#535771","#16655f","#afe6bb"],
    ["#915039","#221a35","#a33b59","#ffce67"],
    ["#f1ac77","#8f4426","#234d84","#65cfcb"],
    ["#b86a47","#442238","#167b90","#ffdebc"]
];
// Hand paths start and end at the wrist in local forearm coordinates.
const openPalm = "Q48-9 54-17C58-21 63-17 60-12L58-8H70C76-8 78-4 75-1Q78 3 73 6Q73 11 65 11H53Q47 11 42 7";
const hands = {
    Explain: openPalm, Listen: openPalm,
    Point: "Q46-11 56-11H78C85-11 85-3 78-3H65Q69 0 66 4Q67 12 59 12H52Q46 11 42 7",
    Think: "Q47-10 55-10H72C78-10 79-2 72-2H64Q68 2 65 5Q66 12 58 12H52Q46 11 42 7"
};
export function palette(person,look={}){
 const [skin,hair,shirt,light]=characterProfile(person).colors||cast[people.indexOf(person)]||cast[0];
 return [look.skin||skin,look.hair||hair,look.shirt||shirt,look.accent||light]
}
export function characterDefaults(person){
 const p=characterProfile(person),index=people.indexOf(person);
 return {
  outfit:defaultCostume(person),
  glasses:p.glasses??[1,3,5,7,10].includes(index),
  beard:p.beard??[1,6,8].includes(index),
  earrings:p.earrings??[0,5,7,9,11].includes(index)
 }
}
export function actor(c, person, pose, time, energy, look={},g={},style) {
    if(drawAnimated(c,person,pose,time,energy,g.direction,false,151,g))return;
    if(classicActor(c,person,pose,time,energy,g,{ground:151}))return;
    const { path, box, dot } = draw(c);
    const index=people.indexOf(person),profile=characterProfile(person),defaults=characterDefaults(person);
    const hairIndex=haircuts.indexOf(look.haircut);
    const i=hairIndex>0?hairIndex-1:(profile.hair??[0,1,2,3,4,5,6,4,1,5,3,0][index]??0);
    const beard=look.beard??defaults.beard,glasses=look.glasses??defaults.glasses,outfit=look.outfit??defaults.outfit;
    const [skin, hair, shirt, light] = palette(person,look);
    if(style==='modern'||style==='expressive'){
        styledActor(c,style,profile,defaults,look,[skin,hair,shirt,light],i,pose,time,energy,g);
        return;
    }
    const wave = Math.sin(time / 340), rise = Math.sin(time / 520) * 2.2;
    c.save();
    c.translate(0, rise);
    c.scale(profile.build??1,1);
    if (i === 0 || i === 2 || i === 5)
        box(-52, -176, 105, 138, 50, hair);
    // Shoulders, collar and a contrasting sleeve.
    path("M-60 42L-57-40Q-55-76-14-76H12Q55-73 56-32L61 42Z", shirt, ink, 3);
    path("M-26-72L-1-38L24-73Q1-82-26-72Z", light);
    box(-14, -100, 30, 44, 14, skin);
    path("M-37-35L-40 37M-4-32V38", "", ink, 2);
    for (const y of [-24, -8, 8])
        dot(3, y, 2.5, white);
    box(-32, -27, 22, 5, 2, light);
    if(outfit!=='Button shirt'){
      path("M-55 39L-52-39Q-51-64-23-71Q0-40 23-71Q53-62 53-32L58 39Z",shirt);
      if(['Blazer','Lab coat'].includes(outfit)){
       const lapel=outfit==='Lab coat'?white:light;
       path("M-23-71L2 26L22-71Q0-40-23-71Z",light);
       path("M-24-71L-39-43L-25-41L-34-29L2 26ZM22-71L36-43L24-41L31-30L2 26Z",lapel,ink,2);
       box(-47,-17,18,22,2,white);box(-45,-12,14,5,1,shirt);
      }else if(outfit==='Scrubs'){
       path("M-23-70L0-39L23-70", "",light,7);box(-44,-18,24,23,4,light)
      }else if(outfit==='Cardigan'){
       path("M-21-69L1-21L22-68M1-20V39","",light,6);
       for(const y of [-9,5,19,33])dot(4,y,2.4,white);
      }else if(outfit==='Utility jacket'){
       path("M-24-70L0-52L24-70M0-51V38","",light,5);
       for(const x of [-45,19]){box(x,-28,26,21,3,light);path("M"+x+" -23h26","",ink,2)}
      }else{path("M-22-69Q0-48 22-69","",light,6);box(-49,12,100,8,1,light)}
    }
    c.save();
    c.translate(g.turn||0, -117+(g.drop||0));
    if(profile.face)c.scale(profile.face[0],profile.face[1]);
    c.rotate((pose === "Think" ? -.12 : .03) + rise * .013 + energy * .038+(g.tilt||0));
    if (i === 0)
        for (let k = 0; k < 11; k++)
            dot(-11 + Math.sin(k * .54) * 40, -10 + Math.cos(k * .54) * 40, 22, hair);
    if (i === 3 || i === 4)
        dot(0, -13, 50, hair, 47);
    if (i === 5)
        dot(-28, -47, 26, hair);
    if(i!==6)dot(3, -3, 44, hair, 54);
    else dot(5,-9,41,skin,41);
    box(-32, -41, 77, 85 + energy * 3, 35, skin);
    dot(-32, 6, 10, skin);
    if (look.earrings??defaults.earrings)
        dot(-33, 15, 5, gold);
    if (i === 2) {
        path("M-43-8Q-37-65 20-53Q49-44 52-13Q27-15 4-35Q-6-15-25-9Q-31 40 41 42L23 71Q-41 58-43-8Z", hair);
        path("M-35 18Q-18 48 32 48", "", light, 4);
    }
    else if (i !== 3 && i!==6) {
        path("M-38 0Q-50-56 8-57Q42-57 52-23Q27-21 10-37Q-1-18-24-17L-29 3Z", hair);
        if (i === 1 || i === 4)
            dot(-11, -45, 30, hair, 18);
    }
    else if(i===3)
        for (let n = 0; n < 6; n++)
            dot(-34 + 14 * n, -35 - 10 * Math.sin(n * .62), 13, hair);
    if (beard)
        path("M-25 9Q-5 31 11 22Q30 18 44 20Q38 53 7 49Q-20 49-25 9Z", hair);
    const blink = time > 0 && (time + i * 471) % 3100 < 106;
    for (const x of [-5, 29]) {
        path("M" + (x - 7) + " "+(-11-(g.brow||0))+"q7 -4 13 0", "", ink, 3);
        if (blink)
            box(x - 4, 2, 10, 2, 1, ink);
        else {
            dot(x + 2, 2, 3.7, ink, 5.4);
            dot(x + 3, 0, 1, white);
        }
        if (glasses) {
            c.strokeStyle = ink;
            c.lineWidth = 3;
            c.beginPath();
            c.arc(x, 3, 13, 0, 2 * Math.PI);
            c.stroke();
        }
    }
    if (glasses)
        path("M8 2Q12-2 16 2M-19 0L-29-3", "", ink, 3);
    path("M15 3L19 12L13 13", "", "#7a372f", 2);
    if(profile.mature)path("M-21 11q5 4 10 3m43 1 8-5M-16-22q21-6 41-3","",skin===hair?white:'#854f47',1.5);
    if (energy > .08) {
        const w=g.form==='Round'?5+energy*2:g.form==='Wide'?12:10;
        const h=g.form==='Teeth'?3:g.form==='Consonants'?3.2:2+energy*(g.form==='Wide'?4.5:7);
        const y=24+energy*1.5;
        if(beard)dot(14,y,w+1.3,skin,h+1.3);
        dot(14,y,w,ink,h);
        c.save();c.beginPath();c.ellipse(14,y,w-.6,h-.6,0,0,Math.PI*2);c.clip();
        if(g.form!=='Round')box(14-w,y-h,2*w,g.form==='Teeth'?4:Math.min(3,h*.62),1,white);
        if(h>4||g.form==='Tongue')dot(14,y+(g.form==='Tongue'?h*.48:h),w*.72,"#ff9681",h*.4);
        c.restore();
    }
    else
        path("M5 23Q14 "+(30+5*(g.smile||0))+" 23 22", "", beard ? white : ink, 3);
    c.restore();
    // The thinking finger rests at the jaw, below the moving mouth.
    let [ex, ey, angle] = pose === "Think" ? [67, -7, -2.04] : pose === "Point" ? [78, -36, -.68] :
        pose === "Listen" ? [61, 3, -2.69] : [74, -17, -1.02];
    if(g.arm){ex+=((g.reach??83)-ex)*g.arm;ey+=((g.height??-42)-ey)*g.arm;angle+=(g.angle-angle)*g.arm}
    path("M37-51L" + ex + " " + ey, "", ink, 32);
    path("M37-51L" + ex + " " + ey, "", shirt, 26);
    c.save();
    c.translate(ex, ey);
    c.rotate(angle + wave * (pose === "Explain" ? .17 : pose === "Think" ? .022 : .042));
    // One silhouette avoids gaps where skin meets skin and seams across the wrist.
    const hand = hands[g.point?'Point':pose];
    path("M10-9Q28-9 42-7" + hand + "Q28 9 10 9Z", skin, ink, 3);
    if (g.point || pose === "Point" || pose === "Think") {
        path("M55-1Q60-3 63-1M57 5L62 5", "", ink, 1.6);
    }
    else {
        path("M61-2L70-2M61 4L69 4", "", ink, 1.6);
    }
    path("M0 0H15", "", ink, 28);
    path("M0 0H15", "", light, 22);
    c.restore();
    c.restore();
}

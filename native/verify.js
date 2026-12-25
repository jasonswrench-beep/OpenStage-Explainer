(async()=>{
  const invoke=window.__TAURI__.core.invoke, $=id=>document.getElementById(id);
  const step=window.__CHECK,summary={step};
  const log=record=>invoke("qa_log",{record:{step,...record}});
  const check=(ok,reason)=>{if(!ok)throw Error(reason)};
  const keyCheck=step==="castlesson"||step==="castrevise";
  // Native QA dispatches shortcuts inside the hidden WebView. The standalone
  // Chrome exercise drives actual Tab, Space and arrow navigation separately.
  const command=(node,key="Enter",ctrlKey=true)=>{
    node.focus();
    check(document.activeElement===node,"Could not focus "+node.id);
    const handled=!node.dispatchEvent(new KeyboardEvent("keydown",{key,ctrlKey,bubbles:true,cancelable:true}));
    check(handled,"Missing shortcut "+key+" on "+node.id);
    (summary.shortcuts??=[]).push([node.id||node.parentElement.id,key,ctrlKey]);
  };
  const wait=async (test,label,seconds=30)=>{
    const started=Date.now();
    while(!test()){
      check(Date.now()-started<seconds*1000,"Timeout waiting for "+label);
      await new Promise(resolve=>setTimeout(resolve,75));
    }
  };
  const change=(el,value,event="input")=>{
    if(typeof value==="boolean")el.checked=value;else el.value=value;
    el.dispatchEvent(new Event(event,{bubbles:true}));
  };
  const ready=()=>!$("edit").hidden&&!$("save").disabled&&!$("copy").disabled&&$("steps").children.length>0;
  const readyOrError=async(test,label,seconds=30)=>{
    await wait(()=>test()||$("status").classList.contains("problem"),label,seconds);
    check(test(),label+" failed. "+$("status").textContent);
  };
  const pick=async(input,sample,filename)=>{
    const bytes=await invoke("qa_sample",{sample});
    const files=new DataTransfer();files.items.add(new File([bytes],filename));
    $(input).files=files.files;$(input).dispatchEvent(new Event("change",{bubbles:true}));
  };
  const capture=async seconds=>{
    change($("seek"),seconds*1000);
    const blob=await new Promise(r=>$("board").toBlob(r));
    await invoke("qa_capture",new Uint8Array(await blob.arrayBuffer()));
    await log({frame:seconds,width:$("board").width,height:$("board").height});
  };
  const saveCopy=async title=>{
    change($("name"),title);
    if(keyCheck)command($("quickBackground"),"s");else $("copy").click();
    await readyOrError(()=>ready()&&$("resultLine").textContent.includes(".osexplain"),"save a copy");
    check(!$("saved").hidden&&$("open").hidden,"Wrong results for saved project");
    check($("checkExport").hidden,"Video checker shown for project file");
    await log({saved:$("resultLine").textContent});
  };
  function materials(){
    $("exportMaterials").open=true;
    change($("includePoster"),true,"change");
    change($("posterScene"),"2","change");
    change($("includeScenes"),true,"change");
    change($("imageNumbers"),"1, 3");
    change($("includeCredits"),true,"change");
    change($("creditNotes"),"Class exercise by Studio 96.");
  }
  const exportVideo=async (bundle,editable=bundle)=>{
    if(keyCheck)command($("copy"));else $("save").click();
    await wait(()=>$("startExport").closest("dialog").open,"open export");
    change($("exportBundle"),bundle,"change");
    if(["materials96","extendedreturn"].includes(step))change($("exportPreset"),"classroom","change");
    if(step==="materials96")materials();
    if(bundle)change($("exportSource"),editable,"change");
    if(step==="materials96"&&bundle){
      check($("packageHelp").textContent.startsWith(editable?"Editable ZIP":"Learner ZIP"),"Unclear lesson contents");
      change($("exportBurn"),false,"change");
    }
    change($("exportPlayer"),true,"change");change($("exportStoryboard"),true,"change");
    await wait(()=>!$("startExport").disabled,"encoder");
    await log({encoder:$("encoderReadiness").textContent,bundle});
    if(keyCheck)command($("exportPreset"));else $("startExport").click();
    await wait(()=>!$("startExport").closest("dialog").open,"accept export");
    await readyOrError(()=>ready()&&$("resultLine").textContent.includes(bundle?"Lesson ZIP exported to":"Video exported to"),"export",step==="extendedreturn"?2500:step==="endurance"?2000:280);
    check(!$("saved").hidden&&$("open").hidden===bundle,"Wrong export links");
    check($("checkExport").hidden===bundle,"Wrong check button after export");
    if(step==="main"&&!bundle)await checkLink("checkExport","Check a video.html");
    if(keyCheck)check(document.activeElement===$("open"),"Play saved video should have focus");
    await log({exported:$("resultLine").textContent,bundle,editable});
  };
  const enter=async sample=>{
    await pick("file",sample,sample+".osexplain");
    await readyOrError(ready,"open "+sample);
    check($("steps").children.length===3,"Expected three scenes");
  };
  const home=async()=>{
    $("back").click();
    await readyOrError(()=>!$("home").hidden&&!$("import").disabled,"home");
  };
  const scene=async index=>{
    $("steps").children[index].click();
    await wait(()=>!$("voice").seeking,"seek to scene "+(index+1));
  };
  const selectStage=(label,value)=>{
    const field=$("paneStage").querySelector('select[aria-label="'+label+'"]');
    check(field,"Missing stage setting "+label);
    const options=Array.from(field.options,o=>o.value);
    check(options.includes(value),"Missing "+value+" from "+options);
    change(field,value,"change");
    return options;
  };
  const teal=async action=>{
    $("openCharacterStudio").click();
    await wait(()=>$("characterStudio").open&&!$("animatedPlay").disabled,"character studio");
    change($("animatedView"),"three-quarter","change");
    await wait(()=>!$("animatedPlay").disabled,"three-quarter drawing");
    const options=Array.from($("animatedMovement").options,o=>o.value);
    check(options.includes("Present")&&options.includes("Cross body")&&options.includes("Wave"),"Missing a turned gesture");
    check(options.includes("March in place"),"Missing walk cycle in a turned view");
    change($("animatedMovement"),action,"change");
    $("applyCharacter").click();
    await readyOrError(()=>ready()&&!$("characterStudio").open,"apply "+action);
    return options;
  };
  const checkPerformance=cards=>{
    check(cards.every(c=>c.host==="Woman in teal"&&c.hostRig?.view==="three-quarter"),"Lost a turned view");
    check(cards.map(c=>c.hostGesture).join(",")==="Wave,At rest,Present","Lost the gesture");
    check(cards[1].interaction==="Double nod"&&cards[2].interaction==="Curious tilt","Lost a response");
    check(cards[1].reactionWord===7&&cards[2].reactionWord===undefined,"Lost automatic or word-specific timing");
    check(cards[1].blocking.shot==="Pan to listener"&&cards[2].blocking.shot==="Reveal both","Lost a camera move");
    return cards.map(c=>[c.hostGesture,c.blocking.shot,c.interaction??null]);
  };
  async function verifyCast(){
    const a=window.OpenStageActors,id="puppet-blue",view="three-quarter";
    let fits=0,walks=0;
    for(const item of a.list){
      for(const angle of ["front",view,"profile","rear"]){
        const walking=a.hasViewWalk(item.id,angle);
        check(walking===!["crutch-user","wheelchair-user"].includes(item.id),"Unexpected walk for "+item.id+" in "+angle);
        if(walking)walks++;
      }
      for(const angle of [view,"profile","rear"]){
        const available=!!a.hasViewArms(item.id,angle);
        check(available===!["crutch-user","wheelchair-user"].includes(item.id),"Unexpected arm fit for "+item.id+" in "+angle);
        if(available)fits++;
      }
    }
    check(fits===108&&walks===144,"Not all standing actors are available");
    await a.load(id,view);
    const c=document.createElement("canvas");
    c.width=a.W;c.height=a.H;
    const g=c.getContext("2d",{willReadFrequently:true});
    const x0=(a.W-a.actor(id).views[view].w*a.S)/2;
    let samples=0,minimum=255;
    // Sample the repaired side inside the torso contour, clear of the genuine
    // cutout at the shoulder. Keep the alpha channel intact for this check.
    for(const pose of ["present","wide","wave","cross","cover"]){
      for(const progress of [0,.48,1]){
        a.render(g,id,{view,pose,progress,time:progress*3.5,tilt:-3,talking:true,voice:{form:"Round",level:.5}});
        const {data}=g.getImageData(Math.round(x0+156*a.S),a.Y+265*a.S,8*a.S,48*a.S);
        for(let i=3;i<data.length;i+=4){minimum=Math.min(minimum,data[i]);samples++}
      }
    }
    check(samples>0&&minimum>=250,"Blue torso leak. Minimum alpha "+minimum);
    return {turnedFits:fits,walkingViews:walks,blueSamples:samples,blueMinimumAlpha:minimum};
  }
  const warn=[];
  addEventListener("error",e=>{warn.push(String(e.message));void log({error:e.message,src:e.filename,line:e.lineno})});
  addEventListener("unhandledrejection",e=>{warn.push(String(e.reason));void log({promise:String(e.reason)})});
  addEventListener("securitypolicyviolation",e=>{void log({csp:e.violatedDirective,blocked:e.blockedURI.slice(0,80)})});
  const checkLink=async (id,expected)=>{
    let opened;
    const stop=await window.__TAURI__.event.listen("qa-companion",e=>{opened=e.payload});
    try{
      $(id).click();
      await readyOrError(()=>opened===expected,"open "+expected,5);
      (summary.companions??=[]).push([id,opened]);
    }finally{stop()}
  };
  try{
    await log({opened:location.pathname,environment:navigator.userAgent,visibility:document.visibilityState});
    await wait(()=>!$("boot")||$("boot").textContent.startsWith("Could"),"launch");
    check(!$("boot"),$("boot")?.textContent);
    await wait(()=>!$("reader").textContent.includes("Finding voices"),"voice list");
    if(step==="main"){
      const panel=$("examplesFolder").closest("details");
      panel.open=true;
      await checkLink("examplesFolder","Examples");
      await checkLink("openChecker","Check a video.html");
      panel.open=false;
    }
    summary.actors=window.OpenStageActors.list.length;
    summary.voices=Array.from($("reader").options,x=>x.text);
    await log(summary);
    check(summary.actors===38,"Actor count changed");
    if(step==="close"){
      change($("script"),"Keep the shoulder steady. Leave the hand relaxed.");
      await log({closing:true});
      await invoke("qa_close");
      return;
    }
    const savedLesson=async title=>{
      const rows=await invoke("recent");
      const row=title?rows.find(x=>x.title===title):rows[0];
      check(row,"Expected a saved lesson");
      return invoke("load_project",{project:row.id,previous:false});
    };
    if(step==="speed96"){
      check($("reader").value==="avatar:af_heart","Expected Heart");
      const text=new TextDecoder().decode(await invoke("qa_sample",{sample:"practice"}));
      change($("script"),text);
      check(text.trim().split(/\s+/).length===120,"Wrong input");
      const start=performance.now(),elapsed=()=>(performance.now()-start)/1000;
      summary.beforePreview=start/1000;
      $("make").click();
      await readyOrError(()=>!$("edit").hidden&&$("voice").readyState>=2,"first scene",110);
      summary.firstScene=elapsed();
      check($("steps").children.length===1&&!$("play").disabled&&!$("jobMeter").closest("[hidden]"),"First scene unavailable");
      $("play").click();
      await readyOrError(()=>$("voice").currentTime>.1,"playing the first scene",5);
      summary.playing=elapsed();
      $("play").click();
      await log({firstScene:summary.firstScene,playing:summary.playing});
      await readyOrError(ready,"complete draft",240);
      summary.total=elapsed();
      summary.scenes=$("steps").children.length;
      check(summary.scenes===15,"Wrong practice scene count");
      check($("jobMeter").closest("[hidden]"),"Progress remained visible");
      const p=await savedLesson();
      check(p.cards.length===15&&p.cards.every(c=>c.take&&c.voiceId==="avatar:af_heart"),"Missing scene or take");
      await log({full:summary.total,scenes:summary.scenes});
      // Check a real edit after the previous 45 second idle period.
      await new Promise(resolve=>setTimeout(resolve,47500));
      await scene(0);$("change").click();await wait(()=>$("dialog").open,"open first scene");
      change($("words"),"Let's try a different approach today.");
      const retake=performance.now();$("apply").click();
      await wait(()=>!$("dialog").open||(!$("apply").disabled&&$("help").textContent.length>0),"first retake",90);
      check(!$("dialog").open,"Warm retake failed "+$("help").textContent);
      summary.retake=(performance.now()-retake)/1000;
      await home();change($("script"),text);$("make").click();
      await readyOrError(()=>!$("edit").hidden&&!$("cancel").hidden,"wait for cancel",120);
      $("cancel").click();
      await wait(()=>!$("home").hidden&&!$("make").disabled,"return after cancel",60);
      check($("script").value===text&&$("status").textContent.includes("Stopped"),"Cancel lost script");
      summary.cancelKeepsScript=true;
    }else if(step==="readings96"||step==="readback96"){
      const text="QDA is a useful method.\nKeep the original words.\nNow read the chart.";
      const say=()=>$("readingList").querySelector('input[name="say"]');
      const open=async id=>{
        $(id).click();
        await wait(()=>$("pronunciationDialog").open&&say(),"pronunciation dialog");
      };
      const apply=async()=>{
        $("readingApply").click();
        await wait(()=>!$("pronunciationDialog").open||!$("readingApply").disabled,"save pronunciations",90);
        check(!$("pronunciationDialog").open,"Could not apply. "+$("readingNote").textContent);
      };
      const verify=(p,reading)=>{
        check(p.pronunciations?.[0]?.say===reading,"Reading did not persist");
        check(p.cards.length===3&&p.cards[0].text==="QDA is a useful method."&&p.draft===text,"Changed words in the project");
      };
      if(step==="readings96"){
        change($("script"),text);
        $("narration").open=true;
        await open("draftReadings");
        change($("readingList").querySelector('input[name="term"]'),"QDA");
        change(say(),"cue dee ay");await apply();
        $("make").click();await readyOrError(ready,"generate pronunciations",140);
        const p=await savedLesson();verify(p,"cue dee ay");
        const expected=await invoke("narrate",{text:"cue dee ay is a useful method.",voiceId:"avatar:af_heart",pace:1});
        const bytes=await invoke("get_take",{project:p.id,digest:p.cards[0].take});
        const a=new Uint8Array(expected),b=new Uint8Array(bytes);
        check(a.length===b.length&&a.every((v,i)=>v===b[i]),"Saved audio differs from the reading");
        await open("lessonReadings");change(say(),"qualitative data analysis");
        check(/one scene|1 scene/i.test($("readingNote").textContent),"Wrong retake count. "+$("readingNote").textContent);
        $("readingApply").click();$("readingCancel").click();
        await wait(()=>!$("readingApply").disabled,"stop retake",50);
        check($("pronunciationDialog").open&&/unchanged/.test($("readingNote").textContent),"Did not stop");
        $("readingCancel").click();await new Promise(resolve=>setTimeout(resolve,150));
        await open("lessonReadings");check(say().value==="cue dee ay","Lost previous rule on cancellation");
        change(say(),"qualitative data analysis");await apply();
        $("undo").click();await readyOrError(()=>ready()&&!$("redo").disabled,"undo readings");
        await open("lessonReadings");check(say().value==="cue dee ay","Undo lost previous rule");
        $("readingCancel").click();await new Promise(resolve=>setTimeout(resolve,150));
        $("redo").click();await readyOrError(()=>ready()&&$("redo").disabled,"redo readings");
        await saveCopy("Pronunciation practice");
        const q=await savedLesson("Pronunciation practice");verify(q,"qualitative data analysis");
        summary.changed=q.cards.map((c,i)=>c.take!==p.cards[i].take);
        check(summary.changed.join(",")==="true,false,false","Wrong narration changed");
        summary.exactMatch=true;
        await exportVideo(false);
      }else{
        await enter("performance");
        await open("lessonReadings");check(say().value==="qualitative data analysis","Lost reading in portable file");
        change(say(),"queue data");$("readingApply").click();
        await wait(()=>!$("readingApply").disabled,"missing voice protection");
        check($("pronunciationDialog").open&&/installed voice/.test($("readingNote").textContent),"Missing voice replaced");
        $("readingCancel").click();
        await saveCopy("Reopened readings");
        const p=await savedLesson("Reopened readings");verify(p,"qualitative data analysis");
        summary.preserved=p.cards.map(c=>c.take);
      }
    }else if(step==="materials96"){
      await enter("pair");
      $("save").click();await wait(()=>$("startExport").closest("dialog").open,"open export");
      change($("exportPreset"),"classroom","change");materials();
      change($("creditNotes"),"file:///private/path");
      check($("saveMaterials").disabled&&$("creditNotes").getAttribute("aria-invalid")==="true","Local file reference accepted");
      change($("creditNotes"),"Class exercise by Studio 96.");
      change($("imageNumbers"),"4-9");
      check($("saveMaterials").disabled&&$("imageNumbers").getAttribute("aria-invalid")==="true","Invalid scenes permitted");
      change($("imageNumbers"),"1–3");
      check(!$("saveMaterials").disabled,"Range rejected");
      $("saveMaterials").click();
      await readyOrError(()=>ready()&&$("resultLine").textContent.includes("Teaching files saved"),"save image folder");
      check(!$("saved").hidden&&$("open").hidden&&$("checkExport").hidden,"Wrong teaching file actions");
      summary.images=$("resultLine").textContent;
      await exportVideo(true,false);
      await exportVideo(true,true);
      $("save").click();await wait(()=>$("startExport").closest("dialog").open,"open export for cancellation");
      change($("exportBundle"),false,"change");
      await wait(()=>!$("startExport").disabled,"encoder");
      $("startExport").click();
      await wait(()=>!$("cancel").hidden&&$("jobMeter").value>=1,"start rendering",40);
      $("cancel").click();
      await readyOrError(()=>ready()&&$("status").textContent.includes("Export canceled"),"cancel movie",30);
      summary.canceled=true;
      await exportVideo(false);
    }else if(step==="materialsreturn"){
      await enter("performance");
      await scene(2);
      await saveCopy("Reopened teaching file");
      const p=await savedLesson("Reopened teaching file");
      check(p.cards.length===3&&p.cards.every(c=>c.take&&c.text),"Incomplete editable source");
      summary.takes=p.cards.map(c=>c.take);
    }else if(step==="extended96"||step==="extendedreturn"){
      const first=step==="extended96",started=performance.now();
      if(first){
        await pick("scriptFile","extendedtext","Extended.vtt");
        await wait(()=>$("script").value||!$("reviewScript").hidden,"caption import");
        if(!$("reviewScript").hidden)$("replaceText").click();
        await pick("audioFile","extended","Extended.wav");
        await wait(()=>$("importNote").textContent.includes("Audio ready")||$("importNote").classList.contains("problem"),"read recording",90);
        check(!$("importNote").classList.contains("problem")&&$("followCues").checked,"Could not combine audio and subtitles. "+$("importNote").textContent);
        $("make").click();
      }else await pick("file","performance","Performance.osexplain");
      await readyOrError(ready,"open long lesson",150);
      summary.importSeconds=(performance.now()-started)/1000;
      summary.scenes=$("steps").children.length;
      summary.ms=Number($("seek").max);
      check(summary.scenes===194&&Math.abs(summary.ms-780000)<=1,"Wrong extent "+summary.scenes+" / "+summary.ms);
      check(!$("sceneJump").hidden,"Missing jump");
      change($("sceneNumber"),"194");$("sceneJump").requestSubmit();
      await wait(()=>$("steps").lastElementChild.getAttribute("aria-current")==="true","jump to last scene");
      await capture(779.3);
      const title=first?"Extended import":"Extended copy";
      await saveCopy(title);
      const p=await savedLesson(title);
      check(p.cards.length===194&&p.cards.every(c=>c.take&&c.text&&c.ms),"Incomplete long save");
      await log({scenes:summary.scenes,ms:summary.ms,importSeconds:summary.importSeconds});
      if(!first){
        const start=performance.now();
        await exportVideo(false);
        summary.exportSeconds=(performance.now()-start)/1000;
      }
    }else if(["draftlesson","reviselesson","castlesson","castrevise"].includes(step)){
      const casting=step.startsWith("cast");
      const before="When a deadline changes",after="When a deadline changes - revised";
      const practice="A coworker says, “Nobody told me the deadline had changed.” Before you defend yourself, try three steps. First, listen. Let the other person finish, even if you think you know what happened. Second, paraphrase. You might say, “You planned around the original deadline and learned about the change this morning. Did I get that right?” Pause and give your coworker a chance to correct you. Third, agree on the next step. Ask, “Would a calendar update help us both keep track of changes?” Wait for an answer before making a promise. Now imagine you’re the coworker. Which response would make you more willing to speak up next time? Listen, paraphrase and agree on a next step. Try it with someone.";
      const revise=step==="reviselesson"||step==="castrevise";
      const time=performance.now();
      if(casting){
        check(document.activeElement===$("script"),"Expected focus in the empty script");
        command($("script"),"/");
        check($("keyboardHelp").open,"Missing keyboard help");
        $("closeKeyboard").click();
      }
      if(!revise){
        check(!$("script").value.trim() && !(await invoke("recent")).length,"A new library is required");
        const voice=Array.from($("reader").options).find(o=>o.value&&o.value!=="silent"&&!o.value.startsWith("avatar:")&&o.text.includes("en-US"));
        check(voice,"English voice missing");
        change($("reader"),voice.value,"change");
        change($("startDesign"),"presenter","change");
        if(casting){
          check(!$("initialCast").hidden&&$("initialGuest").hidden,"Missing presenter selector");
          $("chooseHost").click();
          await wait(()=>$("browseInitialCast").open,"open presenter gallery");
          check($("initialCastTiles").children.length===40,"Missing actors");
          change($("initialCastSearch"),"olive shirt");
          const choices=$("initialCastTiles").querySelectorAll("button:not([hidden])");
          check(choices.length===1,"Expected one olive shirt");
          check(choices[0].tabIndex===0,"No keyboard match");
          command($("initialCastSearch"),"Enter",false);
          check($("startHost").value==="Man in olive shirt","Wrong presenter");
          change($("startHostName"),"Alex");
        }
        change($("script"),practice);
        change($("lessonDraftTitle"),before);
        if(casting)command($("script"));else $("make").click();
        await readyOrError(ready,"new narrated lesson",130);
        await log({buildSeconds:(performance.now()-time)/1000,voice:voice.text,scenes:$("steps").children.length});
      }else{
        await wait(()=>document.querySelectorAll(".recentEntry").length>0,"saved lesson");
        const recent=Array.from(document.querySelectorAll(".recentEntry")).find(r=>r.textContent.includes(before));
        check(recent,"Missing first lesson after restart");
        recent.querySelector("button").click();
        await readyOrError(ready,"open first lesson",90);
      }
      await wait(()=>$("voice").readyState>=1,"prepared narration");
      if(casting)check(document.activeElement===$("play"),"Play should have focus");
      $("start").click();$("play").click();
      await wait(()=>!$("voice").paused&&Number($("seek").value)>1100,"first playback");
      $("play").click();await wait(()=>$("voice").paused,"stopped playback");
      await capture(1.2);
      const lookup=async name=>{
        const rows=await invoke("recent"),item=rows.find(r=>r.title===name);
        check(item,"Missing project "+name+" in "+rows.map(r=>r.title));
        return await invoke("load_project",{project:item.id,previous:false})
      };
      const original=await lookup(before),n=original.cards.findIndex(c=>c.text.includes("calendar update"));
      check(n>0 && original.cards.length>n+1,"Missing the sentence to edit");
      const reference=original.cards.map(c=>c.text).join(" ");
      check(reference===practice,"Original narration differs. "+reference);
      summary.words=reference.trim().split(/\s+/).length;
      summary.scenes=original.cards.length;
      summary.editScene=n+1;
      if(casting){
        command($("play"),"Home",false);
        for(let i=1;i<=n;i++)command($("steps").children[i-1],"ArrowRight",false);
        check($("steps").children[n]===document.activeElement&&document.activeElement.tabIndex===0,"Wrong selected scene");
        await wait(()=>!$("voice").seeking,"seek by keyboard");
      }else await scene(n);
      if(revise){
        $("change").click();
        const field=$("words"),dialog=field.closest("dialog");
        await wait(()=>dialog.open&&field.value.includes("calendar update"),"sentence to change");
        change(field,field.value.replace("calendar update","calendar reminder"));
        if(casting)command(field);else $("apply").click();
        await wait(()=>!dialog.open||(!$("apply").disabled&&$("help").textContent.length>0),"new recording",60);
        check(!dialog.open,"Change failed "+$("help").textContent);
        await readyOrError(ready,"apply sentence");
        await scene(n);
      }
      const roomIndex=revise?16:1,room=window.openStageLocations[roomIndex];
      $(casting?"quickBackground":"openBackgrounds").click();
      await wait(()=>$("backgroundDialog").open,"choose a picture");
      if($("bgIncluded").getAttribute("aria-pressed")!=="true")$("bgIncluded").click();
      change($("bgSet"),"","change");
      change($("bgSearch"),room.name);
      const button=$("bgGallery").querySelector('button[data-index="'+roomIndex+'"]');
      check(button&&!button.hidden,"Missing room "+room.name);
      if(casting){
        command($("bgSearch"),"ArrowDown",false);
        check(document.activeElement===button,"Incorrect room shortcut");
      }
      button.click();
      await wait(()=>$("bgName").value===room.name&&!$("applyBackground").disabled,"open "+room.name);
      if(casting)command(button);else $("applyBackground").click();
      await readyOrError(()=>ready()&&!$("backgroundDialog").open,"set location");
      await scene(n);
      const sampleAt=+$("seek").value/1000+1.3;
      await capture(sampleAt);
      await saveCopy(revise?after:before);
      const saved=await lookup(revise?after:before);
      const current=saved.cards[n];
      check(current.background?.id===room.id,"Changed the wrong background");
      check(saved.cards.length===original.cards.length,"Number of scenes changed");
      for(const [i,card] of saved.cards.entries()){
        check(card.take&&card.marks?.length&&card.ms>0,"Missing narration at "+i);
        if(i!==n)check(JSON.stringify(original.cards[i])===JSON.stringify(card),"Unrelated scene changed "+i);
      }
      if(revise)check(current.text.includes("calendar reminder")&&current.take!==original.cards[n].take,"Did not re-record the changed sentence");
      else check(current.take===original.cards[n].take,"Picture selection changed speech");
      summary.room=room.name;summary.title=saved.title;summary.sampleAt=sampleAt;
      summary.durationMs=Number($("seek").max);
      summary.firstHost=saved.cards[0].host;
      if(casting)check(saved.cards.every(c=>c.host==="Man in olive shirt"&&c.hostLook?.name==="Alex"),"Presenter lost during lesson creation or edit");
      await log({...summary,secondsToSave:(performance.now()-time)/1000});
      await exportVideo(false);
      summary.totalSeconds=(performance.now()-time)/1000;
    }else if(step==="continuous"||step==="retained"){
      const first=step==="continuous";
      if(first){
        await pick("audioFile","continuous","Narration.wav");
        await wait(()=>$("importNote").textContent.includes("Audio ready")||$("importNote").classList.contains("problem"),"read recording",90);
        check(!$("importNote").classList.contains("problem"),"Import failed");
        $("make").click();
      }else{
        await pick("file","retained","Continuous.osexplain");
      }
      await readyOrError(ready,"open one full-length take",120);
      check($("steps").children.length===1&&Number($("seek").max)===600000,"Lost one-track timing");
      const title=first?"Continuous narration":"Reopened narration";
      await saveCopy(title);
      const row=(await invoke("recent")).find(o=>o.title===title);
      check(row,"Missing continuous project");
      const p=await invoke("load_project",{project:row.id,previous:false});
      const c=p.cards[0];
      check(c.continuous&&c.untranscribed&&c.take&&c.ms===600000,"Incomplete continuous recording");
      summary.take=c.take;summary.durationMs=c.ms;summary.reopened=!first;
      await capture(599.3);
    }else if(step==="shortfilm"||step==="endurance"){
      const longer=step==="endurance",expected=longer?60:58,seconds=longer?600:180;
      const title=longer?"Ten minute check":"Three minute check";
      const start=performance.now();
      await pick("file",step,longer?"10-minutes.osexplain":"03-minutes.osexplain");
      await readyOrError(ready,"open "+expected+" scenes",90);
      summary.importSeconds=(performance.now()-start)/1000;
      check($("steps").children.length===expected,"Lost one or more scenes");
      check(Math.abs(Number($("seek").max)-seconds*1000)<.001,"Scene times have changed");
      await scene(0);await capture(1.5);
      await scene(expected-1);await capture(seconds-.7);
      await saveCopy(title);
      const row=(await invoke("recent")).find(o=>o.title===title);
      check(row,"Could not find the saved extended project");
      const saved=await invoke("load_project",{project:row.id,previous:false});
      check(saved.cards.length===expected&&saved.cards.every(c=>c.take&&c.text&&c.ms),"Incomplete saved speech");
      summary.scenes=expected;
      summary.words=saved.cards.map(c=>c.text).join(" ").trim().split(/\s+/).length;
      summary.durationMs=Number($("seek").max);
      await log(summary);
      await scene(0);
      const exportStart=performance.now();
      await exportVideo(false);
      summary.exportSeconds=(performance.now()-exportStart)/1000;
    }else if(step==="tour"){
      await pick("file","tour","Location-tour.osexplain");
      await readyOrError(ready,"open 22 scenes",90);
      check($("steps").children.length===22,"Expected a stage for each location");
      await scene(0);
      await capture(1.4);
      await scene(9);
      await capture(37.6);
      await scene(21);
      await capture(86.4);
      await saveCopy("Location tour");
      const row=(await invoke("recent")).find(o=>o.title==="Location tour");
      check(row,"Missing scene library");
      const p=await invoke("load_project",{project:row.id,previous:false});
      check(p.backgrounds.length===22,"Missing locations");
      summary.rooms=p.cards.map(c=>c.background.id);
      check(new Set(summary.rooms).size===22,"Missing cast shot");
      summary.cover=p.cards.filter(c=>c.hostGesture==="Cover face"||c.guestGesture==="Cover face").length;
      summary.wrists=p.cards.filter(c=>c.hostRig?.wrists||c.guestRig?.wrists).length;
      check(summary.wrists>0,"Missing wrist adjustments");
      await exportVideo(false);
    }else if(step==="props"||step==="propreturn"){
      const first=step==="props";
      await enter(first?"locations":"performance");
      if(first){
        const openGallery=async()=>{
          $("quickProps").click();
          await wait(()=>$("propDialog").open,"open prop library");
        };
        const choose=async query=>{
          change($("propSearch"),query);
          await wait(()=>!$("propApply").disabled||$("propStatus").classList.contains("problem"),"preview "+query);
          check(!$("propApply").disabled,$("propStatus").textContent);
        };
        const add=async()=>{
          $("propApply").click();
          await wait(()=>!$("propDialog").open||$("propStatus").classList.contains("problem"),"insert prop");
          check(!$("propDialog").open,$("propStatus").textContent);
          await readyOrError(ready,"editor after prop insertion");
        };
        await openGallery();
        check($("propGrid").children.length===85,"Incomplete prop library");
        change($("propCategory"),"illustrations","change");
        const tiles=Array.from($("propGrid").querySelectorAll("img"));
        check(tiles.length===61,"Incomplete illustration collection");
        for(const image of tiles)image.loading="eager";
        await Promise.all(tiles.map(image=>image.decode()));
        summary.thumbnails=tiles.length;
        await choose("card reader");
        check($("propName").textContent==="Payment terminal","Search by synonym failed");
        $("propClose").click();
        await openGallery();
        check($("propScene").textContent.includes("0 of 6"),"Cancel added a prop");
        await choose("OS-01");
        change($("propScale"),105);
        await add();
        await openGallery();
        await choose("OS-18");
        $("propStar").click();
        await add();
        selectStage("Entrance","From left");
        selectStage("Exit","To right");
        selectStage("Time per move","1 s");
        await scene(1);
        await openGallery();
        await choose("OS-13");
        await add();
        await scene(2);
        await openGallery();
        $("propScope").querySelector('[data-scope="favorites"]').click();
        await wait(()=>!$("propApply").disabled,"favorite prop");
        check($("propName").textContent==="Book stack","Favorite changed");
        await add();
      }
      await saveCopy(first?"Prop rehearsal":"Reopened props");
      const row=(await invoke("recent")).find(r=>r.title===(first?"Prop rehearsal":"Reopened props"));
      const data=await invoke("load_project",{project:row.id,previous:false});
      const [[counter,books],[divider],[other]]=data.cards.map(c=>c.blocking.props);
      check(counter.size===105&&counter.front,"Counter placement");
      check(books.front&&books.lift>0&&books.z>counter.z,"Countertop alignment");
      check(books.reveal==="Left"&&books.exit==="Right"&&books.travelMs===1000,"Travel settings");
      check(divider.behind&&!divider.front,"Background layer");
      check(other.mediaId===books.mediaId&&data.media.length===3&&data.backgrounds.length===6,"Shared artwork");
      summary.props=data.cards.map(c=>c.blocking.props);
      change($("name"),"Prop rehearsal");
      for(const time of [.2,.6,1.5,4.3,6.5,12.3])await capture(time);
      if(!first)await exportVideo(false);
    }else if(step==="locations"){
      await enter("locations");
      await capture(1.5);
      $("openBackgrounds").click();
      await wait(()=>$("backgroundDialog").open,"backgrounds");
      check($("bgItems").children.length===3,"Three saved photos expected");
      check($("bgName").value==="Counseling office","Initial room mismatch");
      $("bgIncluded").click();
      const gallery=$("bgGallery");
      summary.count=gallery.children.length;
      check(summary.count===52,"Expected 52 included rooms");
      change($("bgSearch"),"dormitory");
      check(gallery.querySelector("button:not([hidden])")?.dataset.index==="10","Earlier room missing");
      change($("bgSearch"),"");
      change($("bgSet"),"3","change");
      const set=Array.from(gallery.querySelectorAll("button:not([hidden])"));
      check(set.length===22&&set[0].dataset.index==="30","Third set is incomplete");
      summary.newRooms=[];
      for(const button of set){
        const position=Number(button.dataset.index),room=window.openStageLocations[position];
        button.click();
        await wait(()=>$("bgName").value===room.name&&!$("applyBackground").disabled,"load "+room.name);
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        check(+$("backgroundFloor").value===room.floor,"Unexpected floor for "+room.name);
        check(+$("backgroundAnchorX").value===room.x,"Unexpected crop for "+room.name);
        check($("bgResolution").textContent.includes("4096 × 1024"),"Incomplete location resolution");
        const v=$("bgFrame"),ctx=v.getContext("2d");
        const data=ctx.getImageData(0,0,v.width,v.height).data;
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),n=>n.toString(16).padStart(2,"0")).join("");
        summary.newRooms.push({id:room.id,position:position+1,name:room.name,frame:digest});
      }
      check(new Set(summary.newRooms.map(o=>o.frame)).size===22,"Duplicate preview");
      change($("bgSearch"),"forest clearing");
      const results=gallery.querySelectorAll("button:not([hidden])");
      check(results.length===1&&results[0].dataset.index==="42","Keyword lookup failed");
      const first=results[0].dataset.id;
      results[0].click();
      await wait(()=>$("bgName").value==="Forest clearing"&&!$("applyBackground").disabled,"choose new room");
      check($("backgroundFloor").value==="73","Unexpected floor");
      $("applyBackground").click();
      await readyOrError(()=>ready()&&!$("backgroundDialog").open,"replace the background");
      await capture(1.5);
      await saveCopy("Location rehearsal");
      const row=(await invoke("recent")).find(r=>r.title==="Location rehearsal");
      check(row,"Missing saved project");
      const data=await invoke("load_project",{project:row.id,previous:false});
      summary.backgrounds=data.backgrounds.map(b=>b.name);
      check(data.backgrounds.length===4&&data.cards[0].background.id===first,"Missing original or new artwork");
      await exportVideo(false);
    }else if(step==="reopen"){
      const rows=await invoke("recent");
      const row=rows.find(r=>r.title==="Location rehearsal");
      check(row,"Missing lesson after restart");
      const versions=await invoke("project_versions",{project:row.id});
      check(versions.length>=2&&versions.every(v=>v.state==="ready"),"Missing media or earlier versions");
      await wait(()=>document.querySelectorAll(".recentEntry").length===rows.length,"recent list");
      const entry=Array.from(document.querySelectorAll(".recentEntry")).find(e=>e.textContent.includes(row.title));
      entry.querySelector("button").click();await readyOrError(ready,"open recent");
      await capture(1.5);
      $("previous").click();
      await wait(()=>$("recoveryVersions").querySelectorAll("button").length===versions.length,"recoveries");
      $("recoveryVersions").querySelector("button").click();
      await readyOrError(()=>ready()&&$("name").value.includes("(Recovered)"),"recover latest");
      await capture(1.5);
      const data=await invoke("load_project",{project:row.id,previous:false});
      const recovered=(await invoke("recent")).find(r=>r.title.includes("(Recovered)"));
      check(recovered&&recovered.id!==row.id,"Independent recovery missing");
      const copy=await invoke("load_project",{project:recovered.id,previous:false});
      check(JSON.stringify(copy.backgrounds)===JSON.stringify(data.backgrounds),"Changed library");
      check(JSON.stringify(copy.cards)===JSON.stringify(data.cards),"Changed framing");
      await exportVideo(true);
      summary.restored=copy.backgrounds.length;
    }else if(step==="performance"||step==="roundtrip"){
      if(step==="performance"){
        await enter("locations");
        summary.turnedGestures=await teal("Wave");
        await scene(1);
        await teal("At rest");
        $("openDirection").click();
        check(!!$("dialogueDirection")&&!$("paneStage").hidden,"Dialogue and camera shortcut failed");
        summary.camera=selectStage("Camera","Pan to listener");
        for(const item of ["Push to speaker","Reveal both","Pan to listener","Pan to speaker","Follow dialogue"])
          check(summary.camera.includes(item),"Missing shot "+item);
        summary.listeners=selectStage("Listener response","Double nod");
        selectStage("React on","8 · report");
        for(const item of ["No added motion","Attentive","Nod","Double nod","Curious tilt"])
          check(summary.listeners.includes(item),"Missing response "+item);
        await scene(2);
        await teal("Present");
        $("showStage").click();
        selectStage("Camera","Reveal both");
        selectStage("Listener response","Curious tilt");
        await saveCopy("Camera rehearsal");
      }else{
        await enter("performance");
        await scene(1);
        $("showStage").click();
        check($("paneStage").querySelector('select[aria-label="Camera"]').value==="Pan to listener","Reopened camera");
        check($("paneStage").querySelector('select[aria-label="Listener response"]').value==="Double nod","Reopened listener");
        check($("paneStage").querySelector('select[aria-label="React on"]').value==="8 · report","Reopened listener timing");
        await saveCopy("Imported performance");
      }
      const row=(await invoke("recent")).find(r=>r.title===(step==="performance"?"Camera rehearsal":"Imported performance"));
      const data=await invoke("load_project",{project:row.id,previous:false});
      summary.settings=checkPerformance(data.cards);
      if(step==="roundtrip"){
        // Keep the visible title identical for preview and export comparisons.
        change($("name"),"Camera rehearsal");
      }
      // The editor slider advances in 10 ms steps. Every 100 ms also falls
      // exactly on an exported frame at 30 fps, including during fast pans.
      for(const time of [1.4,5.1,7.4,8.9,10.7,12.3,14.8])await capture(time);
      if(step==="roundtrip")await exportVideo(false);
    }else if(step==="walk"||step==="walkagain"){
      summary.embedded=!!$("walkExample");
      if(step==="walk"&&summary.embedded){
        check(!$("walkExample").disabled,"Missing walking lesson");
        $("walkExample").click();
      }else{
        await pick("file","performance","Walking.osexplain");
      }
      await readyOrError(ready,"open walking lesson",60);
      summary.scenes=$("steps").children.length;
      summary.title=$("name").value;
      summary.duration=Number($("seek").max)/1000;
      check(summary.duration>3&&summary.scenes>0,"Walking lesson missing narration");
      await wait(()=>$("voice").readyState>=2,"narration loaded");
      $("voice").muted=true;
      $("play").click();
      await wait(()=>!$("voice").paused&&Number($("seek").value)>750,"moving playhead");
      $("play").click();
      await wait(()=>$("voice").paused,"pause");
      summary.playedThrough=Number($("seek").value);
      await log({playedThrough:summary.playedThrough});
      summary.turnMenus=[];
      for(let i=0;i<summary.scenes;i++){
        await scene(i);
        if(!$("openWalk")||$("openWalk").disabled)continue;
        $("openWalk").click();
        const box=$("walkDirection");
        if(!box||$("paneStage").hidden)continue;
        for(const field of box.querySelectorAll('select[aria-label="Turn to"]')){
          summary.turnMenus.push({scene:i+1,value:field.value,options:Array.from(field.options,x=>x.text)});
        }
      }
      check(summary.turnMenus.some(c=>c.options.length>1),"No selectable turns on the stage");
      await scene(0);
      $("openWalk").click();
      const turn=()=>$("walkDirection")?.querySelector('select[aria-label="Turn to"]');
      const initial=turn().value;
      if(step==="walk"){
        const other=initial==="Face left"?"Face right":"Face left";
        selectStage("Turn to",other);
        await readyOrError(()=>ready()&&turn()?.value===other,"turn away from partner");
        $("undo").click();
        await readyOrError(()=>ready()&&turn()?.value===initial&&!$("redo").disabled,"undo turn");
        summary.undo=[initial,other,turn().value];
      }
      // The export and the board must both omit burned-in captions for this comparison.
      if($("cc").getAttribute("aria-pressed")!=="false")$("cc").click();
      if($("burn").checked)change($("burn"),false,"change");
      if(step==="walk")await saveCopy(summary.title);
      const rows=(await invoke("recent")).filter(r=>r.title===summary.title);
      check(rows.length===(step==="walk"?1:2),"Independent walking project missing");
      const cards=[];
      for(const entry of rows){
        const data=await invoke("load_project",{project:entry.id,previous:false});
        check(data.cards.length===summary.scenes,"Lost scenes after saving");
        cards.push(JSON.stringify(data.cards));
      }
      check(new Set(cards).size===1,"Stage directions changed after the portable round trip");
      summary.copies=cards.length;
      // Every tenth of a second lands on both a slider step and an encoded frame.
      const marks=new Set([.2,1.4,1.6,1.8,2.2,2.9,3.1,3.8,4.5,4.7,5,6.4,8.9,10.1,11.9,12.4,12.8,13.4,14.3,15.3,16.1,16.9,18.4,20.3].filter(t=>t<summary.duration));
      for(const t of [...marks].sort((a,b)=>a-b))await capture(t);
      if(step==="walkagain")await exportVideo(false);
    }else if(step==="film"){
      summary.cast=await verifyCast();
      $("filmExample").click();
      await readyOrError(ready,"open sample movie",60);
      summary.scenes=$("steps").children.length;
      for(const time of [1.5,3.25,5.0,8.3,21.2,33.18,40.2,48.8])await capture(time);
      check(summary.scenes>0,"Movie has no scenes");
      const title=$("name").value;
      await saveCopy(title);
      const row=(await invoke("recent")).find(r=>r.title===title);
      const data=await invoke("load_project",{project:row.id,previous:false});
      summary.shots=[...new Set(data.cards.map(c=>c.blocking?.shot))];
      summary.responses=[...new Set(data.cards.map(c=>c.interaction).filter(Boolean))];
      check(summary.shots.some(s=>["Push to speaker","Reveal both","Pan to listener","Pan to speaker","Follow dialogue"].includes(s)),"Film does not use a new shot");
      check(summary.responses.length,"Film does not contain a listener response");
      summary.images=data.backgrounds.length;
      check(summary.images>0,"Missing artwork");
      await exportVideo(false);
    }else if(step==="coverage"){
      const actors=window.OpenStageActors;
      const frame=document.createElement("canvas"),sheet=document.createElement("canvas");
      frame.width=520;frame.height=500;
      const ctx=frame.getContext("2d",{willReadFrequently:true});
      sheet.width=1800;sheet.height=2128;
      const atlas=sheet.getContext("2d");
      let renders=0;
      const poses=[["wide",1],["cross",1],["raise",1],["cover",0],["cover",.25],["cover",.5],["cover",.75],["cover",1],["shoulder",.6]];
      for(const [i,actor] of actors.list.entries()){
        await actors.load(actor.id);
        const still=actor.id==="crutch-user";
        const group=still?[["neutral",0],["nod",.25],["nod",.5]]:poses;
        if(i%10===0){
          atlas.fillStyle="#e8f0f3";atlas.fillRect(0,0,sheet.width,sheet.height);
          atlas.fillStyle="#14354c";atlas.font="bold 25px Segoe UI";
          atlas.fillText("OpenStage   /   Shoulders   •   "+(1+Math.floor(i/10))+" of 4",28,37);
          atlas.font="20px Segoe UI";
          atlas.fillText("Wide arms, Cross body and Cover face from top to bottom. The crutch user nods with both hands supported.",505,37,1260);
        }
        const x=(i%5)*360,y=Math.floor(i%10/5)*1030+60;
        atlas.fillStyle="#173951";atlas.font="bold 19px Segoe UI";
        atlas.fillText(actor.name,x+10,y+30,335);
        for (const [j,[pose,progress]] of group.entries()){
          ctx.clearRect(0,0,frame.width,frame.height);
          check(actors.draw(ctx,actor.id,0,0,520,500,{pose,progress,time:progress*.78}),"Missing pose "+actor.id);
          const rgb=ctx.getImageData(0,0,520,500).data;
          let opaque=0;
          for(let p=3;p<rgb.length;p+=16)if(rgb[p]>200)opaque++;
          check(opaque>1800,actor.id+" is incomplete at "+pose);
          renders++;
          const row=(still?[0,1,2]:[0,1,7]).indexOf(j);
          if(row>=0) {
            const shift=actor.id==="wheelchair-user"?35:0;
            atlas.fillStyle=row%2?"#f6fafb":"#edf4f6";atlas.fillRect(x+6,y+40+row*326,348,318);
            atlas.drawImage(frame,20,shift,480,435,x+8,y+43+row*326,344,312);
          }
        }
        if(i%10===9||i===actors.list.length-1){
          const blob=await new Promise(r=>sheet.toBlob(r));
          await invoke("qa_capture",new Uint8Array(await blob.arrayBuffer()));
          await log({through:actor.name,renders});
        }
      }
      summary.renders=renders;
    }else if(step==="angles"){
      const studio=async()=>{
        $("openCharacterStudio").click();
        await wait(()=>$("characterStudio").open&&!$("animatedPlay").disabled,"load direction controls");
      };
      await enter("eyes");
      await studio();
      $("animatedEyeZoom").click();
      await wait(()=>$("animatedEyeZoom").getAttribute("aria-pressed")==="true","open eye close-up");
      check($("animatedEyeStyle").value==="white","Maya's white eye style missing");
      const cues=$("animatedCues");
      summary.cues=cues.children.length;
      check(summary.cues===4,"Expected four eye cues");
      cues.querySelector('[data-at="1620"] button').click();
      await wait(()=>$("animatedSetCue").textContent.includes("1.62"),"seek to saved blink");
      check($("animatedEyeZoom").getAttribute("aria-pressed")==="true","Missing eye close-up");
      $("cancelCharacter").click();
      await wait(()=>!$("characterStudio").open,"leave eye study");
      await saveCopy("Eye directions");
      await home();
      await enter("turns");
      await studio();
      check($("animatedView").value==="three-quarter"&&$("animatedMovement").value==="Nod","Missing turned nod");
      for(const view of ["profile","rear","front","three-quarter"]){
        change($("animatedView"),view,"change");
        await wait(()=>!$("animatedPlay").disabled,"load "+view);
        const visible=!!$("animatedEyeZoom").getClientRects().length;
        check(visible===(view!=="rear"),"Eye availability in "+view);
      }
      $("cancelCharacter").click();
      await wait(()=>!$("characterStudio").open,"leave view study");
      for(const t of [1.23,1.62,1.93,7.33,12.15])await capture(t);
      await saveCopy("Turned conversation");
      await exportVideo(false);
      const projects=await invoke("recent");
      const row=projects.find(r=>r.title==="Turned conversation");
      const saved=await invoke("load_project",{project:row.id,previous:false});
      summary.views=saved.cards.map(c=>[c.hostRig?.view,c.guestRig?.view]);
      check(summary.views[0][0]==="three-quarter"&&summary.views[1][1]==="profile"&&
        summary.views[2][0]==="profile"&&summary.views[2][1]==="three-quarter","Lost a direction");
      const a=window.OpenStageActors,t=document.createElement("canvas"),ctx=t.getContext("2d",{willReadFrequently:true});
      t.width=a.W;t.height=a.H;
      let poses=0,eyes=0;
      for(const {id}of a.list)for(const view of ["front","three-quarter","profile","rear"]){
        await a.load(id,view);
        for(const blink of [0,1]){
          const stats=a.render(ctx,id,{view,pose:"nod",tilt:blink?4:-5,progress:.35,blink,gaze:1,voice:{level:.85,form:"Open"}});
          check(stats&&!stats.folds&&stats.neck,"Invalid pose "+id+" "+view);
          if(view==="rear")check(!stats.face,"Unexpected rear face");
          else if(view!=="front"&&window.RigFace.humanEyes(id)){
             const count=stats.face.eyes.length;
             check(count===(view==="profile"?1:2),"Eye count "+id);
             eyes+=count;
          }
          poses++;
        }
      }
      summary.poses=poses;summary.eyes=eyes;
      check(poses===304&&eyes===192,"Missing poses");
    }else if(step==="main"){
      await enter("olive");
      await capture(3.1);
      await saveCopy("Olive sleeve check");
      await exportVideo(false);
      await home();
      await enter("pair");
      await capture(2.3);
      await saveCopy("Maya and Eli");
      await exportVideo(true);
      await home();
      const campus=window.openStageCampus;
      check(campus?.complete && campus.naturalWidth>0 && campus.naturalHeight>0,"Missing classroom");
      summary.campus=[campus.naturalWidth,campus.naturalHeight];
      summary.classrooms=[];
      for(const button of ["animatedExample","peopleExample"]){
        $(button).click();
        await readyOrError(ready,button);
        await capture(7);
        summary.classrooms.push(button);
        if(button==="animatedExample")await home();
      }
      const recent=await invoke("recent");
      check(recent.length>=3,"Missing saved lessons");
      summary.projects=recent.map(r=>r.title);
    }else if(step==="restart"){
      const rows=await invoke("recent");
      const row=rows.find(r=>r.title==="Maya and Eli");
      check(row,"Missing lesson after restart");
      const versions=await invoke("project_versions",{project:row.id});
      check(versions.length>=2&&versions.every(v=>v.state==="ready"),"Missing version or media");
      await wait(()=>document.querySelectorAll(".recentEntry").length===rows.length,"recent list");
      const entry=Array.from(document.querySelectorAll(".recentEntry")).find(e=>e.textContent.includes(row.title));
      entry.querySelector("button").click();await readyOrError(ready,"open recent");
      await capture(2.3);
      $("previous").click();
      await wait(()=>$("recoveryVersions").querySelectorAll("button").length===versions.length,"available recoveries");
      const list=$("recoveryVersions").querySelectorAll("button");
      list[1].click();
      await readyOrError(()=>ready()&&$("name").value.includes("(Recovered)"),"recover original");
      await capture(2.3);
      const after=await invoke("recent");
      check(after.length===rows.length+1,"Recovery did not create a new lesson");
      const data=await invoke("load_project",{project:row.id,previous:false});
      const copy=await invoke("load_project",{project:after.find(p=>p.title.includes("(Recovered)")).id,previous:false});
      check(data.title===row.title && copy.id!==data.id && copy.soundtrack.take===data.soundtrack.take,"Recovery mixed project identities or music");
      check(JSON.stringify(copy.cards)===JSON.stringify(data.cards),"Recovered pose or dialogue is different");
      summary.restored=versions.length;
    }else if(step==="kokoro"||step==="kokororeturn"||step==="kokorosaved"){
      const ids=()=>Array.from($("reader").options,x=>x.value).filter(id=>id.startsWith("avatar:"));
      const heart="avatar:af_heart",lily="avatar:bf_lily";
      const {previewLine}=await import("./scene/voiceChoices.js");
      const {decode}=await import("./scene/export.js");
      const duration=async bytes=>{
        const audio=await decode(bytes);
        check(audio.getChannelData(0).some(x=>Math.abs(x)>.05),"Silent Kokoro clip");
        return audio.duration;
      };
      const title="Kokoro voice check";
      if(step==="kokorosaved"){
        check(!ids().length&&$("moreVoices").hidden,"Test requires the system voices only");
        await pick("file","performance","Kokoro.osexplain");
        await readyOrError(ready,"open a saved narration without a speech pack",60);
        await wait(()=>$("voice").duration>1,"saved audio metadata");
        $("change").click();
        await wait(()=>$("dialog").open,"inspect saved take");
        check($("sceneReader").value===heart&&$("sceneReader").selectedOptions[0].disabled,"Missing narrator not retained");
        summary.savedSeconds=$("voice").duration;
      }else{
        await wait(()=>!$("moreVoices").hidden,"Kokoro controls");
        check($("reader").value===heart,"Kokoro Heart should be selected by default");
        check($("narration").querySelector("summary").textContent.includes("Heart"),"Missing default voice label");
        if(step==="kokororeturn"){
          check(ids().length===11&&ids().includes(lily),"Extra voice not retained");
          const row=(await invoke("recent")).find(x=>x.title===title);
          const lesson=await invoke("load_project",{project:row.id,previous:false});
          check(lesson.cards[0].voiceId===heart,"Stored voice changed on restart");
          summary.retained=ids().length;
          summary.take=lesson.cards[0].take;
        }else{
          const split=["af","am","bf","bm"].map(prefix=>ids().filter(id=>id.startsWith("avatar:"+prefix+"_")).length);
          check(ids().length===10&&split.join()==="4,4,1,1"&&!ids().includes(lily),"Incorrect starter voices");
          summary.split=split;
          $("narration").open=true;
          change($("startDesign"),"conversation","change");
          await wait(()=>$("secondVoice").value==="avatar:am_michael","second Kokoro voice");
          const start=performance.now(),catalog=await invoke("kokoro_catalog"),digests=new Set();
          check(catalog.length===28&&catalog.every(row=>row[3]),"Missing voice previews");
          for(const [voiceId] of catalog){
            const data=await invoke("narrate",{voiceId,text:previewLine,pace:1,preview:true});
            check(new DataView(data).getUint32(24,true)===24000&&data.byteLength>48000,"Bad audition file");
            digests.add(Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data))).join());
          }
          check(digests.size===28,"Duplicate audition audio");
          summary.samples=digests.size;
          summary.sampleSeconds=(performance.now()-start)/1000;
          await log(summary);
          let link;
          const stop=await window.__TAURI__.event.listen("qa-voice-link",e=>{link=e.payload});
          $("moreVoices").click();
          await wait(()=>$("voiceLibrary").open&&$("vlGrid").children.length===28,"voice dialog");
          change($("vlStatusFilter"),"extra","change");
          check($("vlGrid").children.length===18,"Expected 18 optional voices");
          change($("vlSearch"),"Lily");
          check($("vlGrid").children.length===1,"Search by name");
          $("vlGrid").querySelector(".vlSample").click();
          await wait(()=>$("vlCurrent").textContent==="Lily"&&$("vlAudio").duration>2,"Lily sample");
          $("vlGrid").querySelector(".vlAction").click();
          await wait(()=>link?.endsWith("/voices/bf_lily.pt?download=true"),"fixed voice download");
          check(link.startsWith("https://huggingface.co/hexgrad/Kokoro-82M/resolve/"),"Unexpected download origin");stop();
          const reject=async(cmd,args)=>{
            let rejected=false;
            try{await invoke(cmd,args)}catch{rejected=true}
            check(rejected,"Accepted unsafe or missing voice in "+cmd);
          };
          await reject("download_kokoro_voice",{voiceId:"avatar:../bf_lily"});
          await reject("narrate",{voiceId:lily,text:"This preset has not been added yet.",pace:1});
          const original=new Uint8Array(await invoke("qa_sample",{sample:"kokorovoice"}));
          const altered=original.slice();altered[altered.length-1]^=1;
          await reject("add_kokoro_voice",altered);
          await pick("voiceFiles","kokorovoice","custom name.pt");
          await wait(()=>ids().includes(lily)&&$("vlMessage").textContent.includes("Added Lily"),"verified voice import");
          check($("reader").value===heart&&$("secondVoice").value==="avatar:am_michael","Import changed speaker choices");
          check(await invoke("add_kokoro_voice",original)===lily&&ids().length===11,"Duplicate voice");
          $("vlGrid").querySelector(".vlAction").click();
          await wait(()=>!$("voiceLibrary").open&&$("reader").value===lily,"select new voice");
          check($("vlAudio").paused,"Sample kept playing");
          change($("reader"),heart,"change");
          change($("startDesign"),"presenter","change");
          change($("script"),"A short walk across campus brings us to the library.");
          const begin=performance.now();
          $("make").click();await readyOrError(ready,"Kokoro narration",140);
          summary.renderSeconds=(performance.now()-begin)/1000;
          await saveCopy(title);
          const row=(await invoke("recent")).find(x=>x.title===title);
          const p=await invoke("load_project",{project:row.id,previous:false});
          check(p.cards[0].voiceId===heart,"Wrong default speaker saved");
          summary.take=p.cards[0].take;
          summary.heart=await duration(await invoke("get_take",{project:row.id,digest:summary.take}));
          summary.lily=await duration(await invoke("narrate",{voiceId:lily,text:"The last train for London departs at eight.",pace:.85}));
          summary.george=await duration(await invoke("narrate",{voiceId:"avatar:bm_george",text:"That is our final stop today.",pace:1.15}));
        }
      }
    }else if(step.startsWith("author")){
      // Started by Author's own round-trip test. Author reads what this leaves in the session.
      check($("save").textContent==="Save to Author"&&$("authorNote"),"Not dressed for Author");
      const send=async words=>{
        $("save").click();
        await wait(()=>$("exportOptions").open,"open save to Author");
        check($("burn").getClientRects().length===0&&$("exportMaterials").getClientRects().length===0&&!$("exportBurn").checked&&$("exportBundle").getClientRects().length===0,"Wrong choices for Author");
        change($("exportPreset"),"classroom","change");
        if(words)change($("authorDescription"),words);
        else check($("authorDescription").value==="Two slides about deadlines","Lost the description");
        await wait(()=>!$("startExport").disabled,"encoder");
        await log({returning:true,scenes:$("steps").children.length});
        $("startExport").click();
        // The window goes when Author has the lesson, so only a problem ends this wait.
        await readyOrError(()=>false,"save to Author",100);
      };
      if(step==="authornew"){
        check($("script").value.startsWith("A deadline changes."),"Lost the words from the slide");
        const selected=Array.from($("reader").options).find(o=>o.value&&!o.value.startsWith("avatar:")&&o.value!=="silent"&&o.text.includes("en-US"));
        check(selected,"Windows voice required");
        change($("reader"),selected.value,"change");
        $("make").click();
        await readyOrError(ready,"new lesson for a slide",60);
        await send("Two slides about deadlines");
      }else{
        check(ready()&&!$("back").getClientRects().length,"The lesson from the slide did not open. "+$("status").textContent);
        if(step==="authorcancel"){
          await log({closing:true});await invoke("qa_close");return;
        }
        await scene(0);$("change").click();await wait(()=>$("dialog").open,"open first scene");
        change($("words"),"A deadline changes late on a Friday, and nobody on the team has been told.");
        $("apply").click();
        await wait(()=>!$("dialog").open||(!$("apply").disabled&&$("help").textContent.length>0),"edit scene",60);
        check(!$("dialog").open,"Could not edit. "+$("help").textContent);
        await send();
      }
    }else if(step==="voice"){
      const selected=Array.from($("reader").options).find(o=>o.value&&!o.value.startsWith("avatar:")&&o.value!=="silent"&&o.text.includes("en-US"));
      check(selected,"Windows voice required");
      change($("reader"),selected.value,"change");
      await pick("scriptFile","script","script.docx");
      await wait(()=>$("script").value||!$("reviewScript").hidden,"Word script");
      if(!$("reviewScript").hidden)$("replaceText").click();
      check($("script").value.includes("Listen carefully"),"Script did not import");
      $("make").click();await readyOrError(ready,"local narration",60);
      await saveCopy("Windows narration");
      const row=(await invoke("recent")).find(r=>r.title==="Windows narration");
      const p=await invoke("load_project",{project:row.id,previous:false});
      const speech=await invoke("get_take",{project:row.id,digest:p.cards[0].take});
      const {decode,rate}=await import("./scene/export.js");
      const audio=await decode(speech);
      const data=audio.getChannelData(0);
      check(data.some(x=>Math.abs(x)>.05),"Silent Windows recording");
      await log({recorded:selected.text,duration:audio.duration,scenes:p.cards.length});
      const {alignRecording}=await import("./scene/localSync.js");
      const aligned=await alignRecording({beats:[{narration:p.cards[0].text}]},data,rate,new AbortController().signal);
      summary.aligned=JSON.stringify(aligned).slice(0,400);
    }
    check(!warn.length, "Unhandled errors. "+warn.join(", "));
    await log({...summary,done:true});
  }catch(error){
    if($("boot")){
      // Say which part of opening never finished: the picture, the editor's code, the voice list or the lessons.
      const answers=command=>Promise.race([invoke(command).then(r=>r.length,e=>String(e)),
        new Promise(resolve=>setTimeout(resolve,5000,"no answer in 5 s"))]);
      const [voices,recent]=await Promise.all([answers("voices"),answers("recent")]);
      await log({stalled:{picture:!!window.openStageCampus,voiceMenu:$("reader").textContent.slice(0,80),
        voices,recent,visibility:document.visibilityState,
        files:performance.getEntriesByType("resource").slice(-6).map(r=>[r.name.slice(-60),Math.round(r.responseEnd)])}});
    }
    await log({done:false,error:String(error),trace:error?.stack,
      startup:$("boot")?.textContent,notice:$("status")?.textContent,import:$("importNote")?.textContent,encoder:$("encoderReadiness")?.textContent});
  }
})()

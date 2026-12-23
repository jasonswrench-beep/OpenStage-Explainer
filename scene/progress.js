export function elapsedLabel(seconds){
  const whole=Math.floor(Math.max(0,seconds));
  return Math.floor(whole/60)+":"+String(whole%60).padStart(2,"0");
}

export function progressEstimate(done,total,elapsed){
  if(done<=0||done>=total||elapsed<4||!Number.isFinite(elapsed)||done<Math.min(3,total/2))return "";
  const left=Math.ceil(elapsed*(total-done)/done);
  if(left<2)return "";
  return left<60?"about "+left+" s left":"about "+Math.ceil(left/60)+" min left";
}

export function activityMeter(get){
  const area=get("jobDetail"),bar=get("jobMeter"),details=get("jobTime");
  let timer,start,phaseStart,last="",done=0,total=0;
  function paint(){
    const now=performance.now(),estimate=progressEstimate(done,total,(now-phaseStart)/1000);
    details.textContent=elapsedLabel((now-start)/1000)+" elapsed"+(estimate?" · "+estimate:"");
  }
  function progress(label,completed,steps){
    if(label!==last||completed<done)phaseStart=performance.now();
    last=label;done=completed;total=steps;
    bar.setAttribute("aria-label",label);
    if(total>0){
      bar.max=total;bar.value=Math.min(done,total);
      bar.setAttribute("aria-valuetext",completed+" of "+steps);
    }else{
      bar.removeAttribute("value");bar.removeAttribute("aria-valuetext");
    }
    paint();
  }
  return {
    start(){
      clearInterval(timer);
      start=phaseStart=performance.now();last="";
      area.hidden=false;progress("Preparing",0,0);
      timer=setInterval(paint,1000);
    },
    progress,
    stop(){clearInterval(timer);area.hidden=true}
  };
}

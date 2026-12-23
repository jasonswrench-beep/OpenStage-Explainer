"""Build a single-file listening guide using the editor's verified audition clips."""
import base64
import json
import re
from kokoro_pack import ROOT, INCLUDED, REVISION, STARTER, VOICES, check
from kokoro_samples import verify_samples

def uri(path,kind):
    return "data:"+kind+";base64,"+base64.b64encode(path.read_bytes()).decode("ascii")

def build():
    native=ROOT/"native"
    clips=STARTER/"Previews"
    info=verify_samples(clips)
    rows=[["avatar:"+k,k[3:].capitalize(),"en-US" if k[0]=="a" else "en-GB",True] for k in VOICES]
    voice_data={"avatar:"+v:uri(clips/(v+".wav"),"audio/wav") for v in VOICES}
    logo=uri(ROOT/"docs/Explainer_Brand/PNG/96x96.png","image/png")
    page=(native/"voiceLibrary.html").read_text("utf8")
    page=page.replace("<dialog ",'<main ').replace("</dialog>","</main>")
    page=page.replace('<h2 id="voiceLibraryTitle">English voices</h2>',
                      '<h1 id="voiceLibraryTitle">Choose a narrator</h1>')
    page=page.replace('<div class="vlTop">','<div class="vlTop"><img width="60" height="60" alt="" src="'+logo+'">')
    page=page.replace('<button type="button" id="closeVoices">Close</button>',
                      '<span class="vlGuideTag">10 included · 18 optional</span><button hidden id="closeVoices"></button>')
    css=(native/"voiceLibrary.css").read_text("utf8")
    lib=(native/"voiceLibrary.js").read_text("utf8").split("export async function setupVoiceLibrary")[0].replace("export function voiceLibrary","function voiceLibrary")
    origin="https://huggingface.co/hexgrad/Kokoro-82M/resolve/"+REVISION+"/voices"
    check(origin in (ROOT/"src-tauri/src/avatar_voice.rs").read_text("utf8"),"Check download source")
    js=lib+"\nconst clips="+json.dumps(voice_data)+";\n"
    js+="voiceLibrary({rows:"+json.dumps(rows)+",installed:()=>new Set("+json.dumps(["avatar:"+v for v in INCLUDED])+'),\n'
    js+="previewLine:"+json.dumps(info["text"])+",sample:id=>clips[id],download:id=>"+json.dumps(origin+"/")+'+id.slice(7)+".pt?download=true"});\n'
    check(not re.search(r"</script",js,re.I),"Invalid script data")
    head="""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src data:; img-src data:; connect-src 'none'; base-uri 'none'">
<title>Choose a narrator · OpenStage Explainer</title><style>"""
    style="""
body{background:#eff3f6;margin:0;padding:28px 16px;color:#102037}
main#voiceLibrary{margin:auto;overflow:visible;max-height:none;width:min(990px,100%);box-shadow:0 12px 44px #10203712}
#voiceLibrary .vlTop{justify-content:flex-start;padding:24px 28px 18px;gap:16px;border-radius:16px 16px 0 0}
#voiceLibrary .vlBrand{letter-spacing:1.8px}
#voiceLibrary h1{margin:3px 0 0;font-size:clamp(25px,4vw,35px);font-weight:700;line-height:1.1;letter-spacing:-1px}
#voiceLibrary .vlGuideTag{margin-left:auto;font-size:14px;color:#325064;font-weight:600}
#voiceLibrary .vlListen{padding:21px 28px;position:sticky;top:0;z-index:2;box-shadow:0 4px 12px #10203718}
#voiceLibrary #vlCurrent{font-size:22px}
#voiceLibrary #vlLine{font-size:17px}
#voiceLibrary .vlListen audio{width:37%;min-width:270px;height:42px}
#voiceLibrary #vlGrid{overflow:visible;min-height:0;padding-bottom:23px}
#voiceLibrary .vlBottom{border-radius:0 0 16px 16px;padding:18px 25px}
#voiceLibrary .vlIncluded{color:#08634f;font-weight:600;font-size:14px}
#voiceLibrary .vlName small{font-size:14px;margin-top:1px}
#voiceLibrary .vlRow{padding:11px 16px;gap:14px;scroll-margin-top:125px}
#voiceLibrary .vlRow>*{scroll-margin-top:135px}
#voiceLibrary .vlFilters{padding-top:21px}
#voiceLibrary .vlSample{min-width:42px;height:42px}
#voiceLibrary .vlCount{padding-block:8px}
#voiceLibrary [hidden]{display:none!important}
#voiceLibrary .vlBottom a{color:#045850}
@media(max-width:775px){
 body{padding:0}
 main#voiceLibrary{max-width:100%;border-radius:0}
 #voiceLibrary .vlListen{padding:14px 16px}
 #voiceLibrary .vlListen audio{width:100%;min-width:0}
 #voiceLibrary #vlLine{font-size:15px}
 #voiceLibrary .vlTop{padding:18px 16px;border-radius:0;position:static}
 #voiceLibrary .vlTop img{width:46px;height:46px}
 #voiceLibrary .vlGuideTag{display:none}
 #voiceLibrary .vlRow{padding:9px 11px;gap:9px}
 #voiceLibrary .vlRow>*{scroll-margin-top:175px}
 #voiceLibrary .vlBottom{padding:15px}
}
@media(max-height:530px){#voiceLibrary .vlListen{position:static}}
</style></head><body>"""
    body=page.replace('</main>','<noscript>Enable JavaScript to hear the offline samples.</noscript></main>')
    end="<script>"+js+"</script></body></html>\n"
    version=json.loads((ROOT/"package.json").read_text("utf8"))["version"]
    dest=ROOT/"ready"/("Kokoro-Voices-"+version+".html")
    dest.write_text(head+css+style+body+end,encoding="utf8",newline="\n")
    print("Verified",len(rows),"voice samples in",dest,"bytes",dest.stat().st_size)

if __name__=="__main__":
    build()

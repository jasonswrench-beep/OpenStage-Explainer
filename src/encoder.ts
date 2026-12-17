// Hardware support varies by WebView, driver, codec and frame size.
// Each attempt owns a new muxer so partial frames never enter a retry.
export type EncodingMode="auto"|"hardware"|"software";
export async function withEncoder<T>(
 mode:EncodingMode,signal:AbortSignal,supported:()=>Promise<boolean>,
 attempt:(kind:"prefer-hardware"|"prefer-software")=>Promise<T>,fallback:()=>void
){
 signal.throwIfAborted();
 if(mode!=="software"){
   const ready=mode==="hardware"||await supported().catch(()=>false);
   signal.throwIfAborted();
   if(ready){
     try{return await attempt("prefer-hardware")}
     catch(error){
       signal.throwIfAborted();
       if(!(error instanceof EncoderFailure))throw error;
       fallback();
     }
   }
 }
 signal.throwIfAborted();
 return attempt("prefer-software");
}
export class EncoderFailure extends Error {
 constructor(reason:unknown){super(reason instanceof Error?reason.message:String(reason),{cause:reason})}
}
export function encoderPreference():EncodingMode{
 try{
   const mode=localStorage.getItem("video-encoder");
   if(mode==="hardware"||mode==="software")return mode;
 }catch{/* Storage can be disabled by policy. */}
 return "auto";
}


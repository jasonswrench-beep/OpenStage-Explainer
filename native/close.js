// Ask the native shell to close only after the latest editor write has finished.
export async function installCloseGuard({busy,hasImport,save,report,question=()=>""}) {
  let closing=false;
  const current=window.__TAURI__.window.getCurrentWindow();
  await current.onCloseRequested(async event=>{
    if(closing){event.preventDefault();return}
    if(busy()){
      event.preventDefault();
      report("Finish or cancel the current operation before closing.");
      return;
    }
    if(hasImport()&&!window.confirm("Your current import is still open. Choose Cancel to return and save a draft, or OK to close without keeping the unfinished import.")){
      event.preventDefault();return;
    }
    const ask=question();
    if(ask&&!window.confirm(ask)){event.preventDefault();return}
    closing=true;
    try {await save()}
    catch(error) {
      report("Could not save the latest edits. "+String(error?.message??error));
      if(!window.confirm("Your latest edits could not be saved. Close anyway?")){
        closing=false;event.preventDefault();
      }
    }
  });
}

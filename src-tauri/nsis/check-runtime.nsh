; Tauri's WebView2 section has read both machine and current-user keys.
; This offline package never runs a bootstrapper or fetches a runtime.
!macro NSIS_HOOK_PREINSTALL
  ${If} $Webview2Version == ""
  ${OrIf} $Webview2Version == "0.0.0.0"
    MessageBox MB_ICONSTOP|MB_OK "OpenStage Explainer needs the Microsoft Edge WebView2 Runtime. Ask your administrator for the offline runtime, then run Setup again." /SD IDOK
    SetErrorLevel 2
    Abort "WebView2 Runtime is missing."
  ${EndIf}
!macroend


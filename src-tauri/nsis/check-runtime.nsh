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


; OpenStage Author looks here to find where Explainer is installed. The entry only says where to look: Author checks the
; program's signature before it starts it. A preview is written apart, so it never stands in for the released app.
; Tauri includes this file before it names the product, so the name is read when a hook is used.
!macro OPENSTAGE_AUTHOR_KEY
  !ifndef OPENSTAGE_KEY
    !if "${PRODUCTNAME}" == "OpenStage Explainer"
      !define OPENSTAGE_KEY "Software\OpenStage\Explainer"
    !else
      !define OPENSTAGE_KEY "Software\OpenStage\Explainer Trial"
    !endif
  !endif
!macroend

!macro NSIS_HOOK_POSTINSTALL
  !insertmacro OPENSTAGE_AUTHOR_KEY
  WriteRegStr HKCU "${OPENSTAGE_KEY}" "InstallFolder" "$INSTDIR"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  !insertmacro OPENSTAGE_AUTHOR_KEY
  ReadRegStr $R0 HKCU "${OPENSTAGE_KEY}" "InstallFolder"
  ${If} $R0 == "$INSTDIR"
    DeleteRegValue HKCU "${OPENSTAGE_KEY}" "InstallFolder"
    DeleteRegKey /ifempty HKCU "${OPENSTAGE_KEY}"
    DeleteRegKey /ifempty HKCU "Software\OpenStage"
  ${EndIf}
!macroend

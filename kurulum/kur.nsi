Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
Name "Regolit"
OutFile "Regolit-Kurulum.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Regolit"
SetCompressor /SOLID /FINAL lzma
SetCompressorDictSize 64
BrandingText "Regolit ${SURUM}"
VIProductVersion "${SURUM}.0"
VIAddVersionKey "ProductName" "Regolit"
VIAddVersionKey "FileDescription" "Regolit kurulumu"
VIAddVersionKey "FileVersion" "${SURUM}"
VIAddVersionKey "LegalCopyright" ""
!define MUI_ICON "regolit.ico"
!define MUI_UNICON "regolit.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Regolit kuruluyor"
!define MUI_WELCOMEPAGE_TEXT "Oyun bilgisayarına kurulacak ve masaüstüne bir simge eklenecek.$\r$\n$\r$\nKayıtların oyunu güncellesen de silinmez."
!define MUI_FINISHPAGE_TITLE "Regolit hazır"
!define MUI_FINISHPAGE_TEXT "Oyunu masaüstündeki simgeden açabilirsin."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Regolit.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Oyunu şimdi aç"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
!define KALDIR "Software\Microsoft\Windows\CurrentVersion\Uninstall\Regolit"
Section
  nsExec::Exec 'taskkill /IM Regolit.exe'
  Pop $0
  Sleep 900
  nsExec::Exec 'taskkill /F /IM Regolit.exe'
  Pop $0
  Sleep 300
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "win\*.*"
  WriteUninstaller "$INSTDIR\Kaldir.exe"
  CreateShortCut "$DESKTOP\Regolit.lnk" "$INSTDIR\Regolit.exe"
  CreateShortCut "$SMPROGRAMS\Regolit.lnk" "$INSTDIR\Regolit.exe"
  WriteRegStr HKCU "${KALDIR}" "DisplayName" "Regolit"
  WriteRegStr HKCU "${KALDIR}" "DisplayVersion" "${SURUM}"
  WriteRegStr HKCU "${KALDIR}" "DisplayIcon" "$INSTDIR\Regolit.exe"
  WriteRegStr HKCU "${KALDIR}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  WriteRegDWORD HKCU "${KALDIR}" "NoModify" 1
  WriteRegDWORD HKCU "${KALDIR}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${KALDIR}" "EstimatedSize" "$0"
  ; oyunun içinden güncellendiyse yeniden aç
  ClearErrors
  ${GetParameters} $R0
  ${GetOptions} $R0 "/YENIDEN" $R1
  IfErrors +2
  Exec '"$INSTDIR\Regolit.exe"'
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /IM Regolit.exe'
  Pop $0
  Sleep 600
  Delete "$DESKTOP\Regolit.lnk"
  Delete "$SMPROGRAMS\Regolit.lnk"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KALDIR}"
SectionEnd

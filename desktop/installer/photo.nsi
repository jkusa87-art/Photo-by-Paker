; Instalator „Przeglądarka i Edytor Zdjęć by Paker” (Photo by Paker) – NSIS 3, kodowanie UTF-8 z BOM
; Plik generowany: tools/gen-nsi.py z tools/photo.nsi.in
Unicode true
ManifestDPIAware true
!define APPNAME "Photo by Paker"
!define PROGID "PakerPhoto.Image"
!define EXE "Photo by Paker.exe"
!ifndef VERSION
  !define VERSION "2.0.27"
!endif
!ifndef SRCDIR
  !define SRCDIR "..\dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerPhoto"

OutFile "Photo-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\Photo by Paker"
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 PakerSoft (pakersoft.com) – licencja GPL v3"
VIAddVersionKey "CompanyName" "Paker"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!include "nsDialogs.nsh"
!include "skroty.nsh"
!include "wznowienie.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\Photo"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"
!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ${NSD_CreateTimer} WelcomeAnimTick 250
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunAsUser
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!define LP_FULL
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!insertmacro MUI_RESERVEFILE_LANGDLL

Name "$(APPTITLE)"
BrandingText "$(APPTITLE) ${VERSION}"
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "Free photo viewer and editor from the Paker family – no account needed.$\r$\n$\r$\nBrowse photos in a folder, zoom, rotate, crop, resize, fix colours, add text and convert many photos at once. Your photos stay on your computer.$\r$\n$\r$\nClick Next to continue."
LangString T_WELCOME_TEXT ${LANG_POLISH} "Darmowa przeglądarka i edytor zdjęć z rodziny programów Paker – bez konta.$\r$\n$\r$\nPrzeglądaj zdjęcia z folderu, powiększaj, obracaj, kadruj, zmieniaj rozmiar, poprawiaj kolory, dodawaj tekst i konwertuj wiele zdjęć naraz. Zdjęcia zostają na Twoim komputerze.$\r$\n$\r$\nKliknij Dalej, aby kontynuować."
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Kostenloser Bildbetrachter und -editor aus der Paker-Familie – ohne Konto.$\r$\n$\r$\nBilder im Ordner durchblättern, zoomen, drehen, zuschneiden, Größe ändern, Farben korrigieren, Text hinzufügen und viele Bilder auf einmal konvertieren. Ihre Bilder bleiben auf Ihrem Computer.$\r$\n$\r$\nKlicken Sie auf Weiter."
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Visionneuse et éditeur photo gratuits de la famille Paker – sans compte.$\r$\n$\r$\nParcourez les photos d’un dossier, zoomez, pivotez, recadrez, redimensionnez, corrigez les couleurs, ajoutez du texte et convertissez de nombreuses photos à la fois. Vos photos restent sur votre ordinateur.$\r$\n$\r$\nCliquez sur Suivant pour continuer."
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Visor y editor de fotos gratuito de la familia Paker, sin cuenta.$\r$\n$\r$\nExplora las fotos de una carpeta, amplía, gira, recorta, cambia el tamaño, corrige colores, añade texto y convierte muchas fotos a la vez. Tus fotos se quedan en tu ordenador.$\r$\n$\r$\nHaz clic en Siguiente para continuar."
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "Visualizzatore ed editor di foto gratuito della famiglia Paker, senza account.$\r$\n$\r$\nSfoglia le foto di una cartella, ingrandisci, ruota, ritaglia, ridimensiona, correggi i colori, aggiungi testo e converti molte foto insieme. Le tue foto restano sul tuo computer.$\r$\n$\r$\nFai clic su Avanti per continuare."
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "Visualizador e editor de fotos gratuito da família Paker – sem conta.$\r$\n$\r$\nPercorra as fotos de uma pasta, amplie, rode, recorte, redimensione, corrija cores, adicione texto e converta muitas fotos de uma vez. As suas fotos ficam no seu computador.$\r$\n$\r$\nClique em Seguinte para continuar."
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Gratis fotoviewer en -editor uit de Paker-familie – zonder account.$\r$\n$\r$\nBlader door foto’s in een map, zoom, draai, snijd bij, wijzig het formaat, corrigeer kleuren, voeg tekst toe en converteer veel foto’s tegelijk. Uw foto’s blijven op uw computer.$\r$\n$\r$\nKlik op Volgende om door te gaan."
LangString T_WELCOME_TEXT ${LANG_CZECH} "Bezplatný prohlížeč a editor fotek z rodiny Paker – bez účtu.$\r$\n$\r$\nProcházejte fotky ve složce, přibližujte, otáčejte, ořezávejte, měňte velikost, upravujte barvy, přidávejte text a převádějte mnoho fotek najednou. Fotky zůstávají ve vašem počítači.$\r$\n$\r$\nPokračujte kliknutím na Další."
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Bezplatný prehliadač a editor fotiek z rodiny Paker – bez účtu.$\r$\n$\r$\nPrechádzajte fotky v priečinku, približujte, otáčajte, orezávajte, meňte veľkosť, upravujte farby, pridávajte text a prevádzajte veľa fotiek naraz. Fotky zostávajú vo vašom počítači.$\r$\n$\r$\nPokračujte kliknutím na Ďalej."
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Безкоштовний переглядач і редактор фото від родини Paker – без облікового запису.$\r$\n$\r$\nПереглядайте фото в папці, збільшуйте, повертайте, обрізайте, змінюйте розмір, виправляйте кольори, додавайте текст і перетворюйте багато фото одразу. Ваші фото залишаються на комп’ютері.$\r$\n$\r$\nНатисніть «Далі», щоб продовжити."
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Бесплатный просмотрщик и редактор фото от семейства Paker – без учётной записи.$\r$\n$\r$\nЛистайте фото в папке, увеличивайте, поворачивайте, обрезайте, меняйте размер, исправляйте цвета, добавляйте текст и преобразуйте много фото сразу. Ваши фото остаются на компьютере.$\r$\n$\r$\nНажмите «Далее», чтобы продолжить."
LangString T_WELCOME_TEXT ${LANG_TURKISH} "Paker ailesinden ücretsiz fotoğraf görüntüleyici ve düzenleyici – hesap gerekmez.$\r$\n$\r$\nBir klasördeki fotoğraflara göz atın; yakınlaştırın, döndürün, kırpın, boyutlandırın, renkleri düzeltin, metin ekleyin ve birçok fotoğrafı tek seferde dönüştürün. Fotoğraflarınız bilgisayarınızda kalır.$\r$\n$\r$\nDevam etmek için İleri’ye tıklayın."
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "来自 Paker 系列的免费照片查看与编辑程序，无需账户。$\r$\n$\r$\n浏览文件夹中的照片，缩放、旋转、裁剪、调整大小、校正颜色、添加文字，并可批量转换照片。照片始终保存在您的电脑上。$\r$\n$\r$\n单击“下一步”继续。"
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString T_FINISH ${LANG_ITALIAN} "Fatto"
LangString T_FINISH ${LANG_PORTUGUESEBR} "Pronto"
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString T_FINISH ${LANG_TURKISH} "Tamam"
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString T_FINISH_TEXT ${LANG_ENGLISH} "Photo Viewer & Editor by Paker is installed.$\r$\n$\r$\nStart the program and open a photo."
LangString T_FINISH_TEXT ${LANG_POLISH} "Przeglądarka i Edytor Zdjęć by Paker jest zainstalowana.$\r$\n$\r$\nUruchom program i otwórz zdjęcie."
LangString T_FINISH_TEXT ${LANG_GERMAN} "Bildbetrachter & Editor by Paker ist installiert.$\r$\n$\r$\nStarten Sie das Programm und öffnen Sie ein Bild."
LangString T_FINISH_TEXT ${LANG_FRENCH} "Visionneuse et Éditeur Photo by Paker est installé.$\r$\n$\r$\nLancez le programme et ouvrez une photo."
LangString T_FINISH_TEXT ${LANG_SPANISH} "Visor y Editor de Fotos by Paker está instalado.$\r$\n$\r$\nInicia el programa y abre una foto."
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Visualizzatore ed Editor Foto by Paker è installato.$\r$\n$\r$\nAvvia il programma e apri una foto."
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Visualizador e Editor de Fotos by Paker está instalado.$\r$\n$\r$\nInicie o programa e abra uma foto."
LangString T_FINISH_TEXT ${LANG_DUTCH} "Fotoviewer & Editor by Paker is geïnstalleerd.$\r$\n$\r$\nStart het programma en open een foto."
LangString T_FINISH_TEXT ${LANG_CZECH} "Prohlížeč a Editor Fotek by Paker je nainstalován.$\r$\n$\r$\nSpusťte program a otevřete fotku."
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Prehliadač a Editor Fotiek by Paker je nainštalovaný.$\r$\n$\r$\nSpustite program a otvorte fotku."
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Переглядач і Редактор Фото by Paker встановлено.$\r$\n$\r$\nЗапустіть програму й відкрийте фото."
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Просмотрщик и Редактор Фото by Paker установлен.$\r$\n$\r$\nЗапустите программу и откройте фото."
LangString T_FINISH_TEXT ${LANG_TURKISH} "Fotoğraf Görüntüleyici ve Düzenleyici by Paker yüklendi.$\r$\n$\r$\nProgramı başlatın ve bir fotoğraf açın."
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "照片查看与编辑 by Paker 已安装。$\r$\n$\r$\n启动程序并打开一张照片。"
LangString T_RUN ${LANG_ENGLISH} "Run Photo Viewer & Editor by Paker"
LangString T_RUN ${LANG_POLISH} "Uruchom Przeglądarka i Edytor Zdjęć by Paker"
LangString T_RUN ${LANG_GERMAN} "Starten: Bildbetrachter & Editor by Paker"
LangString T_RUN ${LANG_FRENCH} "Lancer Visionneuse et Éditeur Photo by Paker"
LangString T_RUN ${LANG_SPANISH} "Ejecutar Visor y Editor de Fotos by Paker"
LangString T_RUN ${LANG_ITALIAN} "Avvia Visualizzatore ed Editor Foto by Paker"
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Visualizador e Editor de Fotos by Paker"
LangString T_RUN ${LANG_DUTCH} "Start Fotoviewer & Editor by Paker"
LangString T_RUN ${LANG_CZECH} "Spustit Prohlížeč a Editor Fotek by Paker"
LangString T_RUN ${LANG_SLOVAK} "Spustiť Prehliadač a Editor Fotiek by Paker"
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Переглядач і Редактор Фото by Paker"
LangString T_RUN ${LANG_RUSSIAN} "Запустить Просмотрщик и Редактор Фото by Paker"
LangString T_RUN ${LANG_TURKISH} "Çalıştır: Fotoğraf Görüntüleyici ve Düzenleyici by Paker"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 照片查看与编辑 by Paker"
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"
LangString M_SHORTCUT ${LANG_ENGLISH} "Photo viewer and editor"
LangString M_SHORTCUT ${LANG_POLISH} "Przeglądarka i edytor zdjęć"
LangString M_SHORTCUT ${LANG_GERMAN} "Bildbetrachter und -editor"
LangString M_SHORTCUT ${LANG_FRENCH} "Visionneuse et éditeur photo"
LangString M_SHORTCUT ${LANG_SPANISH} "Visor y editor de fotos"
LangString M_SHORTCUT ${LANG_ITALIAN} "Visualizzatore ed editor di foto"
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "Visualizador e editor de fotos"
LangString M_SHORTCUT ${LANG_DUTCH} "Fotoviewer en -editor"
LangString M_SHORTCUT ${LANG_CZECH} "Prohlížeč a editor fotek"
LangString M_SHORTCUT ${LANG_SLOVAK} "Prehliadač a editor fotiek"
LangString M_SHORTCUT ${LANG_UKRAINIAN} "Переглядач і редактор фото"
LangString M_SHORTCUT ${LANG_RUSSIAN} "Просмотрщик и редактор фото"
LangString M_SHORTCUT ${LANG_TURKISH} "Fotoğraf görüntüleyici ve düzenleyici"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "照片查看与编辑"
LangString APPTITLE ${LANG_ENGLISH} "Photo Viewer & Editor by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "Photo Viewer & Editor by Paker"
LangString APPTITLE ${LANG_POLISH} "Przeglądarka i Edytor Zdjęć by Paker"
LangString T_WELCOME ${LANG_POLISH} "Przeglądarka i Edytor Zdjęć by Paker"
LangString APPTITLE ${LANG_GERMAN} "Bildbetrachter & Editor by Paker"
LangString T_WELCOME ${LANG_GERMAN} "Bildbetrachter & Editor by Paker"
LangString APPTITLE ${LANG_FRENCH} "Visionneuse et Éditeur Photo by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Visionneuse et Éditeur Photo by Paker"
LangString APPTITLE ${LANG_SPANISH} "Visor y Editor de Fotos by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Visor y Editor de Fotos by Paker"
LangString APPTITLE ${LANG_ITALIAN} "Visualizzatore ed Editor Foto by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Visualizzatore ed Editor Foto by Paker"
LangString APPTITLE ${LANG_PORTUGUESEBR} "Visualizador e Editor de Fotos by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Visualizador e Editor de Fotos by Paker"
LangString APPTITLE ${LANG_DUTCH} "Fotoviewer & Editor by Paker"
LangString T_WELCOME ${LANG_DUTCH} "Fotoviewer & Editor by Paker"
LangString APPTITLE ${LANG_CZECH} "Prohlížeč a Editor Fotek by Paker"
LangString T_WELCOME ${LANG_CZECH} "Prohlížeč a Editor Fotek by Paker"
LangString APPTITLE ${LANG_SLOVAK} "Prehliadač a Editor Fotiek by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Prehliadač a Editor Fotiek by Paker"
LangString APPTITLE ${LANG_UKRAINIAN} "Переглядач і Редактор Фото by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Переглядач і Редактор Фото by Paker"
LangString APPTITLE ${LANG_RUSSIAN} "Просмотрщик и Редактор Фото by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Просмотрщик и Редактор Фото by Paker"
LangString APPTITLE ${LANG_TURKISH} "Fotoğraf Görüntüleyici ve Düzenleyici by Paker"
LangString T_WELCOME ${LANG_TURKISH} "Fotoğraf Görüntüleyici ve Düzenleyici by Paker"
LangString APPTITLE ${LANG_SIMPCHINESE} "照片查看与编辑 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "照片查看与编辑 by Paker"

; Uruchomienie programu na koncie użytkownika (bez uprawnień administratora) – przez Eksploratora.
Function RunAsUser
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  !insertmacro PakerZapiszPrace "Photo by Paker"
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "Photo by Paker"
    StrCpy $INSTDIR "$INSTDIR\Photo by Paker"
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  Delete "$SMPROGRAMS\Photo Viewer & Editor by Paker.lnk"
  Delete "$SMPROGRAMS\Przeglądarka i Edytor Zdjęć by Paker.lnk"
  Delete "$SMPROGRAMS\Bildbetrachter & Editor by Paker.lnk"
  Delete "$SMPROGRAMS\Visionneuse et Éditeur Photo by Paker.lnk"
  Delete "$SMPROGRAMS\Visor y Editor de Fotos by Paker.lnk"
  Delete "$SMPROGRAMS\Visualizzatore ed Editor Foto by Paker.lnk"
  Delete "$SMPROGRAMS\Visualizador e Editor de Fotos by Paker.lnk"
  Delete "$SMPROGRAMS\Fotoviewer & Editor by Paker.lnk"
  Delete "$SMPROGRAMS\Prohlížeč a Editor Fotek by Paker.lnk"
  Delete "$SMPROGRAMS\Prehliadač a Editor Fotiek by Paker.lnk"
  Delete "$SMPROGRAMS\Переглядач і Редактор Фото by Paker.lnk"
  Delete "$SMPROGRAMS\Просмотрщик и Редактор Фото by Paker.lnk"
  Delete "$SMPROGRAMS\Fotoğraf Görüntüleyici ve Düzenleyici by Paker.lnk"
  Delete "$SMPROGRAMS\照片查看与编辑 by Paker.lnk"
  CreateShortCut "$SMPROGRAMS\$(APPTITLE).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"


  ; „Otwórz za pomocą” dla zdjęć (bez przejmowania domyślnego programu)
  WriteRegStr HKLM "Software\Classes\${PROGID}" "" "$(APPTITLE)"
  WriteRegStr HKLM "Software\Classes\${PROGID}\DefaultIcon" "" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "Software\Classes\${PROGID}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}" "FriendlyAppName" "$(APPTITLE)"
!macro PHOTO_EXT E
  WriteRegStr HKLM "Software\Classes\.${E}\OpenWithProgids" "${PROGID}" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".${E}" ""
!macroend
  !insertmacro PHOTO_EXT jpg
  !insertmacro PHOTO_EXT jpeg
  !insertmacro PHOTO_EXT jfif
  !insertmacro PHOTO_EXT png
  !insertmacro PHOTO_EXT gif
  !insertmacro PHOTO_EXT webp
  !insertmacro PHOTO_EXT bmp
  !insertmacro PHOTO_EXT ico
  !insertmacro PHOTO_EXT avif
  !insertmacro PHOTO_EXT svg
  !insertmacro PHOTO_EXT heic
  !insertmacro PHOTO_EXT heif
  !insertmacro PHOTO_EXT tif
  !insertmacro PHOTO_EXT tiff
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "$(APPTITLE)"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  SetRegView 64
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Paker\Photo"
  DeleteRegKey HKLM "Software\Classes\${PROGID}"
  DeleteRegKey HKLM "Software\Classes\Applications\${EXE}"
!macro UNPHOTO_EXT E
  DeleteRegValue HKLM "Software\Classes\.${E}\OpenWithProgids" "${PROGID}"
!macroend
  !insertmacro UNPHOTO_EXT jpg
  !insertmacro UNPHOTO_EXT jpeg
  !insertmacro UNPHOTO_EXT jfif
  !insertmacro UNPHOTO_EXT png
  !insertmacro UNPHOTO_EXT gif
  !insertmacro UNPHOTO_EXT webp
  !insertmacro UNPHOTO_EXT bmp
  !insertmacro UNPHOTO_EXT ico
  !insertmacro UNPHOTO_EXT avif
  !insertmacro UNPHOTO_EXT svg
  !insertmacro UNPHOTO_EXT heic
  !insertmacro UNPHOTO_EXT heif
  !insertmacro UNPHOTO_EXT tif
  !insertmacro UNPHOTO_EXT tiff
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "io.github.jkusa87art.photo"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  Delete "$SMPROGRAMS\Photo Viewer & Editor by Paker.lnk"
  Delete "$SMPROGRAMS\Przeglądarka i Edytor Zdjęć by Paker.lnk"
  Delete "$SMPROGRAMS\Bildbetrachter & Editor by Paker.lnk"
  Delete "$SMPROGRAMS\Visionneuse et Éditeur Photo by Paker.lnk"
  Delete "$SMPROGRAMS\Visor y Editor de Fotos by Paker.lnk"
  Delete "$SMPROGRAMS\Visualizzatore ed Editor Foto by Paker.lnk"
  Delete "$SMPROGRAMS\Visualizador e Editor de Fotos by Paker.lnk"
  Delete "$SMPROGRAMS\Fotoviewer & Editor by Paker.lnk"
  Delete "$SMPROGRAMS\Prohlížeč a Editor Fotek by Paker.lnk"
  Delete "$SMPROGRAMS\Prehliadač a Editor Fotiek by Paker.lnk"
  Delete "$SMPROGRAMS\Переглядач і Редактор Фото by Paker.lnk"
  Delete "$SMPROGRAMS\Просмотрщик и Редактор Фото by Paker.lnk"
  Delete "$SMPROGRAMS\Fotoğraf Görüntüleyici ve Düzenleyici by Paker.lnk"
  Delete "$SMPROGRAMS\照片查看与编辑 by Paker.lnk"
  ${un.GetFileName} "$INSTDIR" $0
  ${If} $0 == "Photo by Paker"
    RMDir /r "$INSTDIR"
  ${Else}
    Delete "$INSTDIR\${EXE}"
    Delete "$INSTDIR\Odinstaluj.exe"
    RMDir "$INSTDIR"
  ${EndIf}
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

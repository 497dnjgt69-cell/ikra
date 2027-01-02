import {createJournal} from "./ui/journal.js";
import {createAtmosphere} from "./ui/atmosphere.js";
import {createTools} from "./ui/tools.js";
import {createTimerControls} from "./ui/timer-controls.js";
import {createMemo} from "./ui/memo.js";
import {createAnatomy} from "./ui/anatomy.js";
import {createFlashcards} from "./ui/flashcards.js";
import {createLibrary} from "./ui/library.js";
import {createMiniPlayer} from "./ui/mini-player.js";
import {createPushSettings} from "./ui/push-settings.js";
import {createAnkiWidget} from "./ui/anki-widget.js";
import { createDockCustomizer } from "./ui/dock-customizer.js";
// Initialization order is intentional: later UI features extend earlier ones.
import initAmbientSounds from "./features/ambient-sounds.js";
import initLanguage from "./i18n/dictionary.js";
import initNotifications from "./ui/notifications.js";
import initAnimations from "./ui/animations.js";
import createApplication from "./core/application.js";
import initWorkspace from "./ui/workspace.js";
import initFocusRoom from "./features/focus-room.js";
import initTimePickers from "./ui/time-pickers.js";
import initProgressWidget from "./ui/progress-widget.js";
import initTooltips from "./ui/tooltips.js";
import initSettingsLayout from "./features/settings.js";
import initPrayerSettings from "./features/prayer-settings.js";
import initPrayerLayout from "./ui/prayer-layout.js";
import initPrayerPicker from "./ui/prayer-picker.js";
import initSessionLayout from "./ui/session-layout.js";
import initAbout from "./features/about.js";
import initTranslation from "./i18n/dom-translator.js";
import initMobileWidgets from "./ui/mobile-widgets.js";
import initReleaseNotes from "./features/release-notes.js";

export function bootstrap(options) {
  initLanguage(); // i18n/dictionary
  initNotifications(); // ui/notifications
  initAnimations(); // ui/animations
  const app = createApplication(options); // services and views
  const workspace = initWorkspace({store:app.store});
  let journal, dockCustomizer, miniPlayer, pushSettings, prayerHub, memo, flashcards, anatomy, timerControls, tools, atmosphere;
  const ankiWidget=createAnkiWidget({store:app.store}); // ui/workspace
  const ambient = initAmbientSounds();
  const dispose = app.dispose;
  app.dispose = () => { stopGroup();group.remove();journal?.dispose(); atmosphere?.dispose(); tools?.dispose(); timerControls?.dispose(); memo?.dispose(); anatomy?.dispose(); flashcards?.dispose(); prayerHub?.dispose(); miniPlayer?.dispose(); pushSettings?.dispose(); ankiWidget.dispose(); dockCustomizer?.dispose(); workspace.dispose(); ambient.dispose(); dispose(); };
  initFocusRoom({ access: app.access }); // features/focus-room
  initTimePickers({
    getWidgetPositions: () => app.store.state.widgetPositions,
  }); // ui/time-pickers
  initProgressWidget(); // ui/progress-widget
  initTooltips(); // ui/tooltips
  initSettingsLayout(); // features/settings
  document.querySelector("#prayermin").closest("label").style.display="none";
  initPrayerSettings(); // features/prayer-settings
  initPrayerLayout(); // ui/prayer-layout
  initPrayerPicker(); // ui/prayer-picker
  initSessionLayout(); // ui/session-layout
  initAbout(); // features/about
  initTranslation(); // i18n/dom-translator
  initMobileWidgets(); // ui/mobile-widgets
  const progressButton=document.querySelector('.dock [aria-controls="progress-card"]');
  if(progressButton)progressButton.dataset.dockId='progress';
  dockCustomizer=createDockCustomizer({store:app.store,dock:document.querySelector('.dock')});
  prayerHub=createLibrary(app);
  memo=createMemo(app);
  flashcards=createFlashcards(app);
  anatomy=createAnatomy({...app,flashcards});
  journal=createJournal(app);
  const group=document.createElement('div');
  group.id='library-tools';
  const library=document.querySelector('#prayerstart');
  library.after(group);
  group.append(...document.querySelectorAll('#memo-tab,#flashcards-tab,#anatomy-tab,#journal-tab'));
  library.setAttribute('aria-controls','library-hub library-tools');
  const syncGroup=()=>{
    const s=app.store.state;
    const open=!!(s.prayerHub||s.memoView||s.flashcardsView);
    if(group.inert===!open && library.hasAttribute('aria-expanded'))return;
    group.inert=!open;
    group.setAttribute('aria-hidden',String(!open));
    library.setAttribute('aria-expanded',String(open));
  };
  syncGroup();
  const stopGroup=app.store.subscribe(syncGroup);
  miniPlayer=createMiniPlayer(app);
  timerControls=createTimerControls(app);
  tools=createTools(app);
  pushSettings=createPushSettings(app);
  atmosphere=createAtmosphere(app);
  initReleaseNotes(); // features/release-notes

  return app;
}



const CACHE = "ikra-v1.27.4-theme-dropdown";

const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./ikra-icon-v2-32.png",
  "./ikra-icon-v2-180.png",
  "./ikra-icon-v2-192.png",
  "./ikra-icon-v2-512.png",
  "./ikra-icon-v2-maskable-512.png",
  "./assets/fonts/caveat-regular.woff",
  "./assets/fonts/cormorant-bold.woff",
  "./assets/anatomy/THREE-LICENSE.txt",
  "./assets/anatomy/cardiovascular-00.bin",
  "./assets/anatomy/cardiovascular-01.bin",
  "./assets/anatomy/cardiovascular-02.bin",
  "./assets/anatomy/cardiovascular-03.bin",
  "./assets/anatomy/cardiovascular-04.bin",
  "./assets/anatomy/cardiovascular-05.bin",
  "./assets/anatomy/digestive-00.bin",
  "./assets/anatomy/digestive-01.bin",
  "./assets/anatomy/digestive-02.bin",
  "./assets/anatomy/digestive-03.bin",
  "./assets/anatomy/digestive-04.bin",
  "./assets/anatomy/digestive-05.bin",
  "./assets/anatomy/endocrine-00.bin",
  "./assets/anatomy/integumentary-00.bin",
  "./assets/anatomy/integumentary-01.bin",
  "./assets/anatomy/integumentary-02.bin",
  "./assets/anatomy/integumentary-03.bin",
  "./assets/anatomy/integumentary-04.bin",
  "./assets/anatomy/integumentary-05.bin",
  "./assets/anatomy/integumentary-06.bin",
  "./assets/anatomy/integumentary-07.bin",
  "./assets/anatomy/integumentary-08.bin",
  "./assets/anatomy/lymphatic-00.bin",
  "./assets/anatomy/manifest.json",
  "./assets/anatomy/muscular-00.bin",
  "./assets/anatomy/muscular-01.bin",
  "./assets/anatomy/muscular-02.bin",
  "./assets/anatomy/muscular-03.bin",
  "./assets/anatomy/muscular-04.bin",
  "./assets/anatomy/muscular-05.bin",
  "./assets/anatomy/muscular-06.bin",
  "./assets/anatomy/muscular-07.bin",
  "./assets/anatomy/muscular-08.bin",
  "./assets/anatomy/muscular-09.bin",
  "./assets/anatomy/muscular-10.bin",
  "./assets/anatomy/muscular-11.bin",
  "./assets/anatomy/muscular-12.bin",
  "./assets/anatomy/muscular-13.bin",
  "./assets/anatomy/muscular-14.bin",
  "./assets/anatomy/muscular-15.bin",
  "./assets/anatomy/muscular-16.bin",
  "./assets/anatomy/nervous-00.bin",
  "./assets/anatomy/nervous-01.bin",
  "./assets/anatomy/nervous-02.bin",
  "./assets/anatomy/nervous-03.bin",
  "./assets/anatomy/nervous-04.bin",
  "./assets/anatomy/nervous-05.bin",
  "./assets/anatomy/nervous-06.bin",
  "./assets/anatomy/reproductive-00.bin",
  "./assets/anatomy/respiratory-00.bin",
  "./assets/anatomy/respiratory-01.bin",
  "./assets/anatomy/respiratory-02.bin",
  "./assets/anatomy/respiratory-03.bin",
  "./assets/anatomy/skeletal-00.bin",
  "./assets/anatomy/skeletal-01.bin",
  "./assets/anatomy/skeletal-02.bin",
  "./assets/anatomy/skeletal-03.bin",
  "./assets/anatomy/skeletal-04.bin",
  "./assets/anatomy/skeletal-05.bin",
  "./assets/anatomy/skeletal-06.bin",
  "./assets/anatomy/skeletal-07.bin",
  "./assets/anatomy/skeletal-08.bin",
  "./assets/anatomy/skeletal-09.bin",
  "./assets/anatomy/skeletal-10.bin",
  "./assets/anatomy/skeletal-11.bin",
  "./assets/anatomy/skeletal-12.bin",
  "./assets/anatomy/skeletal-13.bin",
  "./assets/anatomy/skeletal-14.bin",
  "./assets/anatomy/skeletal-15.bin",
  "./assets/anatomy/urinary-00.bin",
  "./css/academic.css",
  "./css/ambient.css",
  "./css/anatomy.css",
  "./css/base.css",
  "./css/flashcards.css",
  "./css/glass.css",
  "./css/library.css",
  "./css/memo.css",
  "./css/mini-player.css",
  "./css/mobile.css",
  "./css/nature.css",
  "./css/navigation.css",
  "./css/neumorphism.css",
  "./css/notifications.css",
  "./css/prayer-focus.css",
  "./css/prayer-hub.css",
  "./css/prayer-panel.css",
  "./css/refinements.css?v=1.27.4",
  "./css/release-notes.css",
  "./css/timer-controls.css",
  "./css/tools.css",
  "./css/visual-modes.css",
  "./css/workspace.css",
  "./js/app.js",
  "./js/bootstrap.js",
  "./js/config/features.js",
  "./js/config/places.js",
  "./js/config/push.js",
  "./js/controllers/backup.js",
  "./js/controllers/manual-session.js",
  "./js/controllers/planner.js",
  "./js/controllers/prayer-times.js",
  "./js/controllers/settings.js",
  "./js/controllers/statistics.js",
  "./js/controllers/timer.js",
  "./js/core/activity-insights.js",
  "./js/core/anatomy.js",
  "./js/core/anki.js",
  "./js/core/application.js",
  "./js/core/backup-snapshot.js",
  "./js/core/backup-validation.js",
  "./js/core/books.js",
  "./js/core/default-state.js",
  "./js/core/dock.js",
  "./js/core/flashcards-learning.js",
  "./js/core/flashcards.js",
  "./js/core/focus-streak.js",
  "./js/core/memo.js",
  "./js/core/prayer-garden.js",
  "./js/core/statistics.js",
  "./js/core/tools.js",
  "./js/domain/focus-timer.js",
  "./js/domain/prayer-timer.js",
  "./js/domain/prayer-times.js",
  "./js/domain/subjects.js",
  "./js/features/about.js",
  "./js/features/ambient-sounds.js",
  "./js/features/audio.js",
  "./js/features/focus-room.js",
  "./js/features/prayer-reflections.js",
  "./js/features/prayer-settings.js",
  "./js/features/release-notes.js",
  "./js/features/settings.js",
  "./js/features/sound-worker.js",
  "./js/features/theme-sounds.js",
  "./js/i18n/bindings.js",
  "./js/i18n/dictionary.js",
  "./js/i18n/dom-translator.js",
  "./js/platform/anki-connect.js",
  "./js/platform/commerce.js",
  "./js/platform/prayer-api.js",
  "./js/platform/push-client.js",
  "./js/platform/register-service-worker.js",
  "./js/services/access.js",
  "./js/services/ambient-audio.js",
  "./js/services/backup.js",
  "./js/services/flashcards.js",
  "./js/services/focus-timer.js",
  "./js/services/planner.js",
  "./js/services/prayer-timer.js",
  "./js/services/prayer-times.js",
  "./js/services/records.js",
  "./js/services/settings.js",
  "./js/services/store.js",
  "./js/shared/actions.js",
  "./js/shared/dom.js",
  "./js/shared/format.js",
  "./js/ui/activity-insights.js",
  "./js/ui/anatomy-viewer.js",
  "./js/ui/anatomy.js",
  "./js/ui/animations.js",
  "./js/ui/anki-widget.js",
  "./js/ui/anki.js",
  "./js/ui/atmosphere.js",
  "./js/ui/clock.js",
  "./js/ui/dock-customizer.js",
  "./js/ui/flashcards.js",
  "./js/ui/kerahat.js",
  "./js/ui/library.js",
  "./js/ui/memo.js",
  "./js/ui/journal.js",
  "./js/ui/mini-player.js",
  "./js/ui/mobile-widgets.js",
  "./js/ui/notifications.js",
  "./js/ui/planner.js",
  "./js/ui/prayer-controls.js",
  "./js/ui/prayer-hub.js",
  "./js/ui/prayer-layout.js",
  "./js/ui/prayer-panel.js",
  "./js/ui/prayer-picker.js",
  "./js/ui/prayer.js",
  "./js/ui/progress-widget.js",
  "./js/ui/push-settings.js",
  "./js/ui/session-layout.js",
  "./js/ui/statistics.js",
  "./js/ui/time-pickers.js",
  "./js/ui/timer-art.js",
  "./js/ui/timer-controls.js",
  "./js/ui/timer.js",
  "./js/ui/tools-board.js",
  "./js/ui/tools-note.js",
  "./js/ui/tools.js",
  "./js/ui/tooltips.js",
  "./js/ui/workspace.js",
  "./js/vendor/three.module.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(CORE.map((url) => new Request(url, { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("ikra-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.endsWith(".mp3")) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          return caches.match("./index.html");
        }

        return Response.error();
      }),
  );
});

self.addEventListener('push', event => {
  let payload={};try{payload=event.data?.json()||{};}catch{}
  const target=['focus','prayer','home'].includes(payload.target)?payload.target:'home';
  event.waitUntil(self.registration.showNotification(String(payload.title||'IKRA').slice(0,100),{
    body:String(payload.body||'IKRA’dan yeni bir bildirim.').slice(0,300),
    icon:new URL('./ikra-icon-v2-192.png',self.registration.scope).href,
    badge:new URL('./ikra-icon-v2-192.png',self.registration.scope).href,
    tag:String(payload.tag||'ikra-message').slice(0,180),
    data:{target},
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=['focus','prayer','home'].includes(event.notification.data?.target)?event.notification.data.target:'home';
  const url=new URL('./',self.registration.scope);url.searchParams.set('notification',target);
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{
    const existing=clients.find(client=>{const u=new URL(client.url);return u.origin===url.origin&&u.pathname.startsWith(new URL(self.registration.scope).pathname);});
    if(existing){await existing.focus();existing.postMessage({type:'ikra-notification',target});}
    else await self.clients.openWindow(url.href);
  }));
});



# NICHTS KLICKER™

Ein absichtlich sinnloser Büro-Klicker mit Retro-Optik, absurden Ereignissen und einem Chef, der deine Produktivität überwacht.

## Spielen

Das Spiel wird ohne Build-Schritt über GitHub Pages veröffentlicht. `index.html` lädt native JavaScript-Module und relative CSS-Pfade, damit es auch unter einem GitHub-Pages-Projektpfad funktioniert.

Die Seite kann über ihr Web-App-Manifest mit dem Namen „Nichts Klicker“ zum Home-Bildschirm hinzugefügt werden. Das App-Icon liegt unter `icon/`; der Startpfad zeigt auf die GitHub-Pages-Hauptseite.

## Wiederhergestellte Version

Die aktuelle `main`-Historie bezeichnet den letzten Commit als Version 3.20, dieser Commit enthält jedoch eine leere `index.html` und keine Änderungen am Spielcode. Die vorherige Version 3.19 (`ae1cd24`) enthält die vollständige Standalone-Version; sie ist deshalb die Basis dieses Refactorings.

Aus Version 3.20 sind keine Dirty-Rendering-, Graph-Caching-, DOM-, Partikel- oder Performance-Messwert-Änderungen belegbar. Sie wurden nicht rekonstruiert oder als vorhanden behauptet. Die ursprünglichen Intervalle und Darstellungsabläufe aus 3.19 bleiben erhalten.

## Projektstruktur

- `index.html`: Spieloberfläche und zentraler Modul-Einstieg
- `css/`: allgemeine Oberfläche, Büro, Figuren, Animationen und responsive Regeln
- `js/main.js`: Spielstart, UI-Ereignisse und Zusammenspiel der Systeme
- `js/game-state.js`, `js/save-system.js`: Zustand, Legacy-Speicherung und Wiederherstellung
- `js/shop.js`, `js/achievements.js`, `js/prestige.js`: Fortschrittssysteme
- `js/boss-system.js`, `js/employee-system.js`, `js/event-system.js`: Chef-Zeitregeln, Figuren und Zufallsereignisse
- `js/rendering.js`, `js/performance.js`, `js/debug.js`: Darstellung, pausierbare Timer und Debug-Anzeige
- `tests/game-systems.test.mjs`: fokussierte Tests für Zustand, Shop, Prestige und Chefkontrolle

## Erhaltene Funktionen

Klicks, Level/XP/Ränge, Shop, frei platzierbare Gegenstände, Büro, Mitarbeiter und Chefkontrollen, Verwarnungen/Kündigung, Excel-Arbeitsmodus, Arbeitszeitbetrug, Prestige, Erfolge und Geheimnisse, Zufallsereignisse, Chaosmodus, goldener Mitarbeiter, Entwicklermodus/Cheats, Debug-HUD, Drag-and-drop, Animationen und lokale Speicherung stammen unverändert aus der wiederhergestellten 3.19-Version.

Spielstände verwenden weiterhin den Schlüssel `nichtsKlicker` sowie die URL-Hash-Sicherung. Die getrennte Entwickler-Sitzung und deren Wiederherstellung bleiben erhalten. Die Chefkontroll-Session, Timer, Verwarnungsschwellen, Excel-Schutz, Pausen- und Chaoslogik wurden nicht vereinfacht; die reine Schwellenberechnung liegt jetzt in `js/boss-system.js`.

## Prüfen

```sh
npm test
for file in js/*.js; do node --check "$file"; done
```

## Bekannte Einschränkung

Die verlorenen Performance-Änderungen aus dem als 3.20 bezeichneten Commit sind nicht rekonstruierbar. Der Refactor baut auf dem nachweislich vollständigen 3.19-Spiel auf und vermeidet daher erfundene Mechaniken oder behauptete Optimierungen.

Comic Neue wird weiterhin optional von Google Fonts geladen; bei blockiertem Netzwerk greift die vorhandene lokale Schrift-Fallback-Kette.

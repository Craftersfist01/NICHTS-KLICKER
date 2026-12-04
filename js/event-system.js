export const randomEvents=[
 ['Server-Schluckauf','Der Server hat kurz aufgehört zu existieren. +500 NICHTS.',s=>s.points+=500],
 ['Kaffeepause','Die Kaffeemaschine macht Pause. Du bekommst trotzdem +25 XP.',s=>s.xp+=25],
 ['Prüfung angekündigt','Die Personalabteilung kommt. Du hast dich erfolgreich hinter einem Graphen versteckt.',s=>s.fraudSeconds+=45],
 ['Büroklammer-Knappheit','Alle Büroklammern sind jetzt digital. +1.200 NICHTS.',s=>s.points+=1200],
 ['Unnötige Wartung','Es wurde nichts repariert. Dafür gibt es +3 Klickkraft.',s=>s.power+=3],
 ['Fehlalarm','Ein Alarm wurde ausgelöst, weil jemand gearbeitet hat. Das warst nicht du.',s=>s.badStreak=Math.min(50,s.badStreak+3)]
];

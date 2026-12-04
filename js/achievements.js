export const achievements=[
{id:'firstClicks',name:'Finger vorhanden',desc:'35-mal klicken',test:s=>s.clicks>=35,icon:'👆'},
{id:'sock',name:'Textilfund',desc:'Level 4 und 260 Klicks',test:s=>s.level>=4&&s.clicks>=260,icon:'🧦'},
{id:'brick',name:'Bauaufsicht',desc:'Level 7 und 900 Klicks',test:s=>s.level>=7&&s.clicks>=900,icon:'🧱'},
{id:'bad',name:'Kontrolliert schlecht',desc:'10 schlechte Klickrhythmen treffen',test:s=>s.badHits>=10,icon:'🥴'},
{id:'secret',name:'Du solltest das nicht wissen',desc:'Finde den geheimen Knopf im Zimmer',test:s=>s.secrets>=1,icon:'🕵️'},
{id:'century',name:'Unnötig ausdauernd',desc:'1000 Klicks',test:s=>s.clicks>=1000,icon:'⌛'},
{id:'bug1',name:'Das ist kein Feature',desc:'Finde den unsichtbaren Pixel',test:s=>s.bugs.includes('pixel'),icon:'🐛'},
{id:'bug2',name:'404: Fehler nicht gefunden',desc:'Klicke die kaputte Wandmeldung',test:s=>s.bugs.includes('wall'),icon:'🧱'},
{id:'bug3',name:'Bildschirm-Schluckauf',desc:'Erwische den Logo-Glitch',test:s=>s.bugs.includes('logo'),icon:'📺'},
{id:'bug4',name:'Diagramm mit Persönlichkeit',desc:'Finde den Datenfehler',test:s=>s.bugs.includes('chart'),icon:'📉'},
{id:'bug5',name:'QA-Abteilung',desc:'Finde alle absichtlichen Bugs',test:s=>['pixel','wall','logo','chart'].every(x=>s.bugs.includes(x)),icon:'🧪'},
{id:'paper',name:'Pappologe',desc:'Level 13 und 5000 Klicks',test:s=>s.level>=13&&s.clicks>=5000,icon:'📦'}
];
export function checkAchievements(state,log){achievements.forEach(a=>{if(!state.unlocked[a.id]&&a.test(state)){state.unlocked[a.id]=true;log('ERFOLG FREIGESCHALTET: '+a.name)}})}
export function renderAchievements(state,element){element.innerHTML=achievements.map(a=>`<div class="achievement ${state.unlocked[a.id]?'':'off'}"><b>${state.unlocked[a.id]?a.icon:'🔒'}</b><div><strong>${a.name}</strong><br>${a.desc}</div><span style="margin-left:auto">${state.unlocked[a.id]?'ERREICHT':'???'}</span></div>`).join('')}

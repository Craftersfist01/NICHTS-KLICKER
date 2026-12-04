export const items=[
{id:'crumb',name:'Einzelne Brotkrume',emoji:'🍞',desc:'Eine Krume. Ein Anfang. Mehr nicht.',cost:120,type:'ugly',gain:1,kind:'power',unlock:{clicks:35},pos:[69,72]},
{id:'sock',name:'Einsame Socke (feucht)',emoji:'🧦',desc:'Ihr Gegenstück wurde nie gefunden.',cost:2600,type:'ugly',gain:4,kind:'power',unlock:{level:4,clicks:260},pos:[49,78]},
{id:'brick',name:'Dekorativer Ziegel',emoji:'🧱',desc:'Er sieht aus, als wäre er falsch herum.',cost:18000,type:'ugly',gain:14,kind:'power',unlock:{level:7,clicks:900},pos:[83,83]},
{id:'spoon',name:'Löffel ohne Löffelteil',emoji:'🥄',desc:'Ein Griff mit großen Träumen.',cost:95000,type:'useless',gain:45,kind:'power',unlock:{level:10,clicks:2400},pos:[30,82]},
{id:'paper',name:'Nasse Pappe',emoji:'📦',desc:'Der heilige Gral der Wertlosigkeit.',cost:420000,type:'ugly',gain:9,kind:'auto',unlock:{level:13,clicks:5000},pos:[61,54]},
{id:'fan',name:'USB-Ventilator ohne Rotor',emoji:'🌀',desc:'Bewegt vor allem deine Erwartungen.',cost:1900000,type:'useless',gain:35,kind:'auto',unlock:{level:16,clicks:9000},pos:[17,78]},
{id:'rock',name:'Zertifizierter Kiesel',emoji:'🪨',desc:'Hat ein Zertifikat. Sonst nichts.',cost:8500000,type:'ugly',gain:145,kind:'auto',unlock:{level:20,clicks:16000},pos:[91,70]},
{id:'printer',name:'Drucker mit nur einer Taste',emoji:'🖨️',desc:'Druckt stündlich eine leere Seite.',cost:42000000,type:'useless',gain:650,kind:'auto',unlock:{level:24,clicks:26000},pos:[39,56]},
{id:'chair',name:'Stuhl mit negativem Komfort',emoji:'🪑',desc:'Du sitzt schlechter und steigst schneller auf.',cost:220000000,type:'ugly',gain:2600,kind:'auto',unlock:{level:29,clicks:42000},pos:[76,56]},
{id:'cloud',name:'Glas mit WLAN',emoji:'🥛',desc:'Empfängt keine Netzwerke, nur Scham.',cost:1400000000,type:'useless',gain:12500,kind:'auto',unlock:{level:35,clicks:70000},pos:[52,35]},
{id:'toaster',name:'Toaster für Eiswürfel',emoji:'🧊',desc:'Ein technischer Rückschritt.',cost:9000000000,type:'ugly',gain:60000,kind:'auto',unlock:{level:42,clicks:110000},pos:[12,47]},
{id:'cone',name:'Verkehrshütchen im Innenraum',emoji:'🚧',desc:'Der Raum ist jetzt gesperrt.',cost:65000000000,type:'useless',gain:300000,kind:'auto',unlock:{level:50,clicks:180000},pos:[88,40]}
];
export function itemCost(item, state) {
  return Math.floor(Number(item.cost) * Math.pow(1.72, Number(state.owned[item.id] || 0)));
}

export function isItemUnlocked(item, state, achievements) {
  const achievement = item.achievement
    ? achievements.find(entry => entry.id === item.achievement)
    : null;
  return (
    (!item.unlock.level || state.level >= item.unlock.level) &&
    (!item.unlock.clicks || state.clicks >= item.unlock.clicks) &&
    (!achievement || state.unlocked[item.achievement] || achievement.test(state))
  );
}

export function renderShop({state, tab, achievements, format, element}) {
  const list = items.filter(
    item => tab === 'all' || item.type === tab || (tab === 'auto' && item.kind === 'auto')
  );

  element.innerHTML = list.map(item => {
    const unlocked = isItemUnlocked(item, state, achievements);
    const cost = itemCost(item, state);
    const enough = (Number(state.points) || 0) >= cost;
    const unmet = [];
    if (item.unlock.level && state.level < item.unlock.level) {
      unmet.push('Level ' + item.unlock.level);
    }
    if (item.unlock.clicks && state.clicks < item.unlock.clicks) {
      unmet.push(format(item.unlock.clicks) + ' Klicks');
    }
    const unlockText = unmet.length
      ? 'Freischaltung: ' + unmet.join(' + ')
      : 'Noch nicht verfügbar';
    const details = unlocked
      ? item.desc
      : unlockText;
    const ownership = unlocked
      ? 'Besitz: ' +
        (state.owned[item.id] || 0) +
        ' • ' +
        (item.kind === 'power' ? '+' + item.gain + ' Klickkraft' : '+' + item.gain + ' Nichts/s')
      : 'Erst Voraussetzungen erfüllen';
    const buttonText = !unlocked
      ? 'GESPERRT'
      : enough
        ? 'KAUFEN'
        : 'FEHLT: ' + format(Math.max(0, cost - (Number(state.points) || 0))) + ' N';

    return `<div class="shopitem ${unlocked ? '' : 'locked'}"><div><strong>${unlocked ? item.name : '??? Gesperrter Gegenstand'}</strong><small>${details}<br>${ownership}</small></div><div class="price" title="Exakter Preis: ${cost.toLocaleString('de-DE')} N">${unlocked ? format(cost) + ' N' : '🔒'}<br><button type="button" data-buy="${item.id}" ${!unlocked ? 'disabled' : ''}>${buttonText}</button></div></div>`;
  }).join('');
}

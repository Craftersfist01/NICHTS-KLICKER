export function renderStats(state, {currentDate, fmt, rank, need, badMult, fmtTime, $}) {
  if (state.todayDate !== currentDate()) {
    state.today = 0;
    state.todayDate = currentDate();
  }

  $('fraudTime').textContent = fmtTime(state.fraudSeconds);
  $('fraudRate').textContent =
    Math.min(
      100,
      Math.round(state.fraudSeconds / Math.max(1, (Date.now() - state.start) / 1000) * 100)
    ) + '%';
  $('count').textContent = fmt(state.total);
  $('currency').textContent = fmt(state.points);
  $('level').textContent = state.level;
  $('rank').textContent = rank();
  $('warningCount').textContent = Math.min(3, Number(state.bossWarnings) || 0) + '/3';
  $('power').textContent = fmt(state.power);
  $('persec').textContent = fmt(state.auto);
  $('today').textContent = state.today;
  $('xpbar').style.width = Math.min(100, state.xp / need() * 100) + '%';
  $('xptext').textContent = fmt(state.xp) + ' / ' + fmt(need());
  $('skill').textContent =
    'Skill: ' +
    (state.level < 4
      ? 'Leere Hände'
      : state.level < 9
        ? 'Professionelle Leere'
        : state.level < 16
          ? 'Nichts-Akrobat'
          : 'Transzendente Untätigkeit') +
    ' ' +
    Math.ceil(state.level / 4);
  $('badbonus').textContent = badMult().toFixed(2).replace('.', ',') + '×';
  $('brain').textContent = state.level > 12 ? 'Abwesend' : 'Niedrig';
  $('roi').textContent = (state.auto ? '+' : '-') + Math.floor(state.auto * 3 + 900) + '%';
}

function drawOne(id, values, color, label, fixedMax, $) {
  const canvas = $(id);
  const context = canvas.getContext('2d');
  const {width, height} = canvas;
  context.clearRect(0, 0, width, height);
  context.strokeStyle = '#bbb';
  context.lineWidth = 1;

  for (let y = 15; y < height; y += 26) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  const max = fixedMax || Math.max(10, ...values);
  context.strokeStyle = color;
  context.lineWidth = 4;
  context.beginPath();
  values.forEach((value, index) => {
    const x = index / (values.length - 1) * width;
    const y = height - 8 - Math.max(0, value) / max * (height - 22);
    if (index) context.lineTo(x, y);
    else context.moveTo(x, y);
  });
  context.stroke();
  context.fillStyle = '#222';
  context.font = '12px Comic Sans MS';
  context.fillText(label || 'DATEN: UNKLAR', 8, 14);
}

export function drawGraphs(state, $) {
  const projectedHistory = state.history.map(
    (value, index) => Math.max(0, 100 - value * 3 + (index % 5) * 7)
  );
  drawOne('chart1', projectedHistory, '#e00083', null, null, $);
  drawOne('chart2', state.history, '#638800', null, null, $);
  drawOne('chart3', state.fraudHistory, '#d0007f', 'BETRUGSINDEX · 0–100', 100, $);
}

// Translate the regular Sunday time without implying that a stream is confirmed.
function usualSunday(now) {
  const eastern = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', hourCycle: 'h23'
  });
  const parts = date => Object.fromEntries(eastern.formatToParts(date).map(p => [p.type, +p.value]));
  const { year, month, day, hour } = parts(now);
  const date = new Date(Date.UTC(year, month - 1, day, 16));
  const days = (7 - date.getUTCDay()) % 7;
  date.setUTCDate(day + (days === 0 && hour >= 12 ? 7 : days));
  date.setUTCHours(16 + 11 - parts(date).hour);
  return date;
}
function showLocalTime() {
  const label = document.getElementById('local');
  const format = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
  label.textContent = 'Your time · ' + format.format(usualSunday(new Date()));
  label.hidden = false;
}
if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
  showLocalTime();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showLocalTime(); });
}

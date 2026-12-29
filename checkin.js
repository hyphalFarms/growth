// One local wall-clock check-in. Calendar exports freeze the UTC instant at export.
const Checkin = (() => {
  const minute = 60000;
  function local(when) {
    const d = new Date(when);
    const parts = [d.getFullYear(), d.getMonth()+1, d.getDate(), d.getHours(), d.getMinutes()];
    const input = typeof when === 'string' && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(when);
    // A round trip catches invalid dates and spring-forward times that JS shifts.
    if (!input || !parts[0] || parts.some((v,i) => v !== Number(input[i+1]))) {
      throw new RangeError('Choose a valid local check-in date and time.');
    }
    return d;
  }

  function after(dateISO, days, hhmm='09:00') {
    if (!Number.isSafeInteger(days) || days < 1) throw new RangeError('Use a positive whole number of days.');
    // Advance the calendar date separately so a 23-hour day still ends at the chosen hour.
    const d = new Date(dateISO + 'T00:00:00Z');
    if (!Number.isFinite(+d) || d.toISOString().slice(0,10) !== dateISO || !d.getUTCFullYear()) {
      throw new RangeError('Choose a valid starting date.');
    }
    d.setUTCDate(d.getUTCDate() + days);
    const when = d.toISOString().slice(0,10) + 'T' + hhmm;
    local(when);
    return when;
  }

  function status(when, now=new Date()) {
    const delta = Math.floor(+local(when)/minute) - Math.floor(+now/minute);
    if (!Number.isFinite(delta)) throw new RangeError('Invalid current time.');
    if (!delta) return {state:'due', label:'Due now'};
    const n = Math.abs(delta);
    const duration = [Math.floor(n/1440), Math.floor(n/60)%24, n%60]
      .map((v,i) => v ? v+'dhm'[i] : '').filter(Boolean).join(' ');
    return delta > 0 ? {state:'upcoming', label:duration+' remaining'}
                     : {state:'overdue', label:duration+' overdue'};
  }

  function stamp(d) {
    if (d.getUTCFullYear() < 1 || d.getUTCFullYear() > 9999) throw new RangeError('Choose a date within the calendar range.');
    return d.toISOString().slice(0,19).replace(/[-:]/g,'') + 'Z';
  }
  // Fold at 75 UTF-8 octets without cutting a character in two.
  function fold(line) {
    const encoder = new TextEncoder();
    let out='', used=0;
    for (const ch of line) {
      const size = encoder.encode(ch).length;
      if (used + size > 75) { out += '\r\n '; used=1; }
      out += ch;
      used += size;
    }
    return out;
  }
  function ics(when, study, now=new Date()) {
    const start = local(when), end = new Date(+start + 15*minute);
    const name = String(study || '').replace(/[\x00-\x1f\x7f]+/g,' ').trim() || 'Photo study';
    const title = 'Growth check-in: ' + name.replace(/[\\,;]/g,'\\$&');
    let id=2166136261;
    for (const ch of name) id = Math.imul(id ^ ch.codePointAt(0), 16777619) >>> 0;
    return [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hyphal Farms//Growth//EN',
      'BEGIN:VEVENT','UID:'+stamp(start)+'-'+id+'@growth.hyphalfarms.com',
      'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),
      'SUMMARY:'+title,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY',
      'DESCRIPTION:Take a follow-up photo for Growth.','END:VALARM',
      'END:VEVENT','END:VCALENDAR',''
    ].map(fold).join('\r\n');
  }
  return {after, status, ics};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Checkin;

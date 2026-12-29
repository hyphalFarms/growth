const test = require('node:test');
const assert = require('node:assert/strict');
const Checkin = require('../checkin.js');
// Pin this test process so local wall time and DST expectations are reproducible.
process.env.TZ = 'America/Chicago';

test('check-ins use calendar days across leap days, year end and DST', () => {
  assert.equal(Checkin.after('2028-02-28',1),'2028-02-29T09:00');
  assert.equal(Checkin.after('2026-12-30',2,'12:15'),'2027-01-01T12:15');
  assert.equal(Checkin.after('2026-03-07',1),'2026-03-08T09:00');
  assert.equal(Checkin.after('2026-10-31',1),'2026-11-01T09:00');
});

test('reject invalid day counts, dates and nonexistent local times', () => {
  for (const days of [0,-1,1.5,'7',NaN,Infinity]) {
    assert.throws(()=>Checkin.after('2026-01-01',days),RangeError);
  }
  assert.throws(()=>Checkin.after('2026-02-29',1),RangeError);
  assert.throws(()=>Checkin.after('2026-03-07',1,'02:30'),RangeError);
  for (const when of ['2026-03-08T02:30','2026-12-24T24:00','2026-02-30T11:00','', '2026-01-01T10:00Z']) {
    assert.throws(()=>Checkin.status(when),RangeError);
    assert.throws(()=>Checkin.ics(when,'Test'),RangeError);
  }
});

test('count down actual minutes, then show the due minute and overdue time', () => {
  const at = now => Checkin.status('2026-03-08T09:00', new Date(now));
  assert.deepEqual(at('2026-03-07T09:00'),{state:'upcoming',label:'23h remaining'});
  assert.deepEqual(at('2026-03-08T08:59:59'),{state:'upcoming',label:'1m remaining'});
  assert.deepEqual(at('2026-03-08T09:00:59'),{state:'due',label:'Due now'});
  assert.deepEqual(at('2026-03-10T13:05'),{state:'overdue',label:'2d 4h 5m overdue'});
});

test('calendar uses UTC, 15 minutes, a display alert and a repeatable event ID', () => {
  const make = (name,time) => Checkin.ics('2026-12-31T17:55',name,new Date(time));
  const uid = event => event.match(/^UID:.+$/m)[0];
  const event = make('Window','2026-12-20T12:00:00Z');
  assert.equal(uid(event),uid(make('Window','2026-12-21T12:00:00Z')));
  assert.notEqual(uid(event),uid(make('Shelf','2026-12-21T12:00:00Z')));
  assert.ok(event.includes('DTSTAMP:20261220T120000Z\r\nDTSTART:20261231T235500Z\r\nDTEND:20270101T001000Z'));
  assert.ok(event.includes('BEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY'));
  assert.ok(event.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'));
});

test('calendar escapes text, rejects line injection and folds multibyte titles', () => {
  const name = 'A,B;C\\D\r\nATTENDEE:Test ' + '🌱'.repeat(30);
  const ics = Checkin.ics('2026-12-30T09:00',name);
  assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
  assert.doesNotMatch(ics,/^ATTENDEE:/m);
  const unfolded = ics.replace(/\r\n /g,'');
  assert.ok(unfolded.includes('SUMMARY:Growth check-in: A\\,B\\;C\\\\D ATTENDEE:Test ' + '🌱'.repeat(30)));
});

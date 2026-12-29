// State saved in each pair. Nothing is scheduled on a remote service.
const Review = (() => {
  const $ = id => document.getElementById(id);
  const signed = (n, digits = 1) => {
    if (n === null) return '—';
    if (n !== 0 && Math.abs(n) < 10 ** -digits)
      return (n < 0 ? '−' : '+') + '<' + (10 ** -digits).toFixed(digits) + '%';
    return (n > 0 ? '+' : '') + n.toFixed(digits) + '%';
  };
  function restore(data, frames) {
    const {target, when, prior} = data || {};
    const plan = {target:null, when:'', prior:null};
    if (target != null) {
      plan.target = Analysis.range(target.low, target.high);
      if (!(Analysis.interval(frames[0].date, frames[1].date) > 0)) throw Error('Missing target dates.');
    }
    if (when) {Checkin.status(when); plan.when=when}
    if (prior && prior.end === frames[0].date)
      plan.prior = Analysis.carry(prior.change, prior.start, prior.end);
    return plan;
  }

  function render(change, frames, plan, sample) {
    const dates = frames.map(f=>f.date);
    const {days, rate, previous, band} = Analysis.compare(change,...dates,plan.target,plan.prior);
    $('elapsed').textContent = days === null || days < 0 ? '—' : days + (days === 1 ? ' day' : ' days');
    $('actual').textContent = signed(change);
    $('daily').textContent = signed(rate,2);
    $('previous').hidden = previous === null;
    if (previous !== null) {
      const delta = rate - previous;
      $('previous').textContent = 'Previous daily average '+signed(previous,2)+
        ' · '+(Math.abs(delta)<.005 ? 'Similar to this interval' :
          Math.abs(delta).toFixed(2)+' percentage points '+(delta>0?'higher':'lower')+' now');
    }
    $('gauge').hidden = !band;
    const label = $('comparison'), note = $('rangeNote');
    note.textContent = 'Compare the same visible feature on both dates. Area alone cannot establish health.';
    if (change === null) {
      label.textContent = 'Align the photos and approve both outlines for an analysis.';
    } else if (days === null) {
      label.textContent = 'Add both photo dates to compare the pace.';
    } else if (days <= 0) {
      label.textContent = days === 0 ? 'Same-day photos work for checking repeatability. A daily rate needs different dates.' :
        'The dates are reversed. Switch the photos or correct the dates.';
    } else if (!band) {
      label.textContent = 'Set an expected range for this interval to compare the result.';
      note.textContent = 'The daily average compounds to the observed change. Two photos cannot show the path in between.';
    } else {
      const {low,high}=plan.target;
      const left = Math.min(low,change,0), right = Math.max(high,change,0);
      const pad = Math.max(.01,(right-left)*.075);
      const pos = x => 100*(x-left+pad)/(right-left+2*pad);
      $('band').style.left = pos(low)+'%';
      $('band').style.width = (pos(high)-pos(low))+'%';
      $('marker').style.left = pos(change)+'%';
      label.textContent = band+(sample?' example':' your')+' range of '+low+'% to '+high+'% over '+days+(days===1?' day':' days');
      note.textContent = 'Dot = measured change. Green band = '+(sample?'illustrative target':'your target')+'. This comparison cannot establish health.';
    }
    tick(plan.when);
  }

  function tick(when) {
    const status = when ? Checkin.status(when) : null;
    $('timer').textContent = status ? status.label : 'Choose your next photo time';
    $('timer').dataset.state = $('next').dataset.state = status?.state || '';
    $('nextLabel').textContent = !status ? 'Set check-in' :
      status.state === 'upcoming' ? 'Check '+new Date(when).toLocaleDateString('en-US',{month:'short',day:'numeric'}) :
      status.state === 'due' ? 'Check now' : 'Check overdue';
    $('calendar').hidden = !status || status.state !== 'upcoming';
    $('clearWhen').hidden = !status;
    const formatted = when ? new Date(when).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})+' local. ' : 'Times are local. ';
    $('timeNote').textContent = formatted + (status && status.state !== 'upcoming' ?
      'Choose a new time for the next check.' : 'Import the calendar file for an alert outside this tab.');
  }
  function sync(when) {
    $('when').value = when;
    $('timeError').hidden = true;
    tick(when);
  }
  function today() {
    const d = new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  return {render, restore, tick, sync, today};
})();

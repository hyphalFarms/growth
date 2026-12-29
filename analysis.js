// All rates describe changes in projected polygon area, with dates as calendar days.
const Analysis = (() => {
  function day(value) {
    if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return null;
    const d = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(+d) || !d.getUTCFullYear() || d.toISOString().slice(0,10) !== value) return null;
    return +d / 86400000;
  }
  function interval(start, end) {
    const a = day(start), b = day(end);
    return a === null || b === null ? null : b - a;
  }
  function daily(change, days) {
    if (!Number.isFinite(change) || change <= -100 || !Number.isInteger(days) || days < 1) return null;
    return 100 * Math.expm1(Math.log1p(change / 100) / days);
  }
  function range(low, high) {
    if (!Number.isFinite(low) || !Number.isFinite(high) || low < -100 || high > 1000000 || low > high)
      throw Error('Use a low and high percentage in order, from −100 to 1,000,000.');
    return {low, high};
  }
  function compare(change, start, end, target, prior) {
    const days = interval(start, end);
    const rate = daily(change, days);
    if (rate === null) return {days, rate, band:null, previous:null};
    let band = null;
    if (target) {
      const {low, high} = range(target.low, target.high);
      // Allow for floating-point round-off at an inclusive boundary.
      band = change < low - 1e-9 ? 'Below' : change > high + 1e-9 ? 'Above' : 'Within';
    }
    const previous = prior && prior.end === start ?
      daily(prior.change, interval(prior.start, prior.end)) : null;
    return {days, rate, band, previous};
  }
  function carry(change, start, end) {
    if (daily(change,interval(start,end)) === null) return null;
    return {start, end, change};
  }
  return {day, interval, daily, range, compare, carry};
})();
if (typeof module !== 'undefined') module.exports = Analysis;

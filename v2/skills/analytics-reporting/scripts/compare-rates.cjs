const fs = require('node:fs');

function sumKnown(counts) {
  if (!counts.length || counts.includes(null)) return null;
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (!Number.isSafeInteger(total)) throw new Error('Count exceeds integer precision');
  return total;
}

function period(rows) {
  if (!Array.isArray(rows)) throw new Error('Expected disjoint count pairs for a period');
  for (const pair of rows) {
    if (!Array.isArray(pair) || pair.length !== 2)
      throw new Error('Expected a [matched, eligible] pair');
    const [n, d] = pair;
    if (pair.some(v => v !== null && (!Number.isSafeInteger(v) || v < 0)))
      throw new Error('Counts must be nonnegative integers or null');
    if (n !== null && d !== null && n > d) throw new Error('Matched exceeds eligible');
  }
  const matched = sumKnown(rows.map(pair => pair[0]));
  const eligible = sumKnown(rows.map(pair => pair[1]));
  return { matched, eligible, percent: matched !== null && eligible > 0 ? 100 * matched / eligible : null };
}

function compare(input) {
  const baseline = period(input.baseline);
  const current = period(input.current);
  const changePoints = current.percent === null || baseline.percent === null
    ? null : current.percent - baseline.percent;
  return { baseline, current, changePoints };
}

module.exports = { compare };

if (require.main === module) {
  try {
    console.log(JSON.stringify(compare(JSON.parse(fs.readFileSync(0, 'utf8'))), null, 2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const skills = path.resolve(__dirname, '../v2/skills');
function render(t, skill, script, input) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'norm-brand-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filename = path.join(dir, 'input.json');
  const output = path.join(dir, 'report.html');
  fs.writeFileSync(filename, JSON.stringify(input));
  execFileSync(process.execPath, [path.join(skills, skill, 'scripts', script), filename, '--output', output]);
  return fs.readFileSync(output, 'utf8');
}

test('a generated portrait report contains only local presentation assets and preserves the findings', t => {
  const html = render(t, 'bland-branded-document', 'build_document.cjs', {
    title: 'Handoff review', pages: [{ title: 'Verification < timing', blocks: [
      { type: 'metrics', items: [
        { value: '5/6', title: 'Baseline', text: 'Same six replay calls' },
        { value: '6/6', title: 'Candidate', text: 'Required transfer preserved' }
      ] }
    ] }]
  });
  assert.match(html, /Verification &lt; timing/);
  for (const value of ['5/6', '6/6', '01 / 01', 'data:image/png;base64,', 'data:font/woff2;base64,']) assert.ok(html.includes(value), value);
  assert.doesNotMatch(html, /<script\b|fonts\.google|(?:href|src)=['"]https?:\/\//i);
});

test('an explicitly requested deck uses the slide master and keeps every slide printable offline', t => {
  const html = render(t, 'bland-branded-deck', 'build_deck.cjs', {
    title: 'Call performance', slides: [
      { layout: 'title', title: 'Call performance' },
      { layout: 'body', title: 'Review <sample>', bullets: ['Equal call counts'], build: true }
    ]
  });
  assert.match(html, /Review &lt;sample&gt;/);
  assert.match(html, /data-build|reveal pending/);
  for (const value of ['Equal call counts', '@media print', 'data:image/png;base64,', 'data:font/woff2;base64,']) assert.ok(html.includes(value), value);
  assert.doesNotMatch(html, /fonts\.google|<script\s+src=/i);
});

test('document blocks escape text and preserve validated link targets', t => {
  const link = { text: 'Review <&>', url: 'https://example.test/view?q=a&b=2' };
  const html = render(t, 'bland-branded-document', 'build_document.cjs', {
    title: 'Handoff', pages: [{ layout: 'summary', eyebrow: "A 'B'", title: ['Review ', link], blocks: [
      { type: 'paragraph', lead: true, text: ['See\n', link] },
      { type: 'section', rule: true, title: 'Results', paragraphs: ['Repeated input'] },
      { type: 'numbered', title: 'Steps', items: [{ title: 'Check', paragraphs: [42] }] },
      { type: 'deadline', label: 'Owner', value: 'Operator', note: 'Friday' },
      { type: 'rows', title: 'Evidence', items: [{ title: '<source>', text: 'Trace' }] }
    ] }]
  });
  for (const marker of ['class="page terms"', 'data-component="Page 1: Review Review &lt;&amp;&gt;"', 'A &#x27;B&#x27;', 'See<br><a href="https://example.test/view?q=a&amp;b=2">Review &lt;&amp;&gt;</a>',
    'class="section"', '<span class="index">01</span>', '<p>42</p>', '<small>Friday</small>', '<h3>&lt;source&gt;</h3>']) assert.ok(html.includes(marker), marker);
});

test('all deck layouts preserve the summary audience, builds and literal template text', t => {
  const item = { title: '<route>', text: 'Text', promise: 'Benefit', bullets: ['one'] };
  const html = render(t, 'bland-branded-deck', 'build_deck.cjs', { slides: [
    { layout: 'summary', customer_safe: false, title: 'Internal', items: [item] },
    { layout: 'summary', customer_safe: true, title: 'External', items: [item] },
    { layout: 'title', title: '@@FONTS@@', subtitle: 'Subtitle' },
    { layout: 'columns', detail: true, build: true, title: 'Columns', items: [item, item] },
    { layout: 'grid', title: 'Grid', items: [item] },
    { layout: 'loop', build: true, title: 'Loop', items: Array(6).fill(item), center: { title: 'Center', subtitle: 'Six steps' } }
  ] });
  for (const marker of ['data-audience="internal"', 'data-audience="customer"', 'data-label="@@FONTS@@"',
    'detail-columns', 'class="promise">Benefit', 'class="body item-grid"', 'id="loop-arrow-6"',
    'loop-step-6 reveal pending', 'data-loop-at="6"', 'Center<span>Six steps</span>', '&lt;route&gt;']) assert.ok(html.includes(marker), marker);
});

for (const [skill, script, list] of [
  ['bland-branded-document', 'build_document.cjs', 'pages'],
  ['bland-branded-deck', 'build_deck.cjs', 'slides']
]) {
  test(skill + ' requires --force to replace an output and preserves it on invalid input', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'norm-brand-cli-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const input = path.join(dir, 'input.json'), output = path.join(dir, 'nested', 'out.html');
    const args = [path.join(skills, skill, 'scripts', script), input, '--output', output];
    const run = (...options) => execFileSync(process.execPath, [...args, ...options], { stdio: 'pipe' });
    const save = title => fs.writeFileSync(input, JSON.stringify({ title, [list]: [{ title, blocks: [] }] }));
    save('Original'); run();
    save('Revised'); assert.throws(() => run(), /--force/);
    assert.match(fs.readFileSync(output, 'utf8'), /<title>Bland \| Original<\/title>|<title>Original<\/title>/);
    run('--force');
    const revised = fs.readFileSync(output, 'utf8');
    assert.ok(revised.includes('Revised'));
    const invalid = list === 'pages'
      ? { title: 'Unsafe link', blocks: [{ type: 'paragraph', text: { text: 'click', url: 'JaVaScRiPt:alert(1)' } }] }
      : { layout: 'summary', title: 'Missing audience', items: [] };
    fs.writeFileSync(input, JSON.stringify({ title: 'Invalid', [list]: [invalid] }));
    assert.throws(() => run('--force'), list === 'pages' ? /mailto URL/ : /customer_safe/);
    assert.equal(fs.readFileSync(output, 'utf8'), revised);
  });
}

test('the installed PDF helper reports usage before loading optional host dependencies', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'norm-brand-installed-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const helper = path.join(dir, 'export_pdf.cjs');
  fs.copyFileSync(path.join(skills, 'bland-branded-document', 'scripts', 'export_pdf.cjs'), helper);
  const run = (...args) => execFileSync(process.execPath, [helper, ...args], {
    cwd: dir, env: { ...process.env, NODE_PATH: '' }, stdio: 'pipe'
  });
  assert.throws(() => run(), /Usage: export_pdf/);
  assert.throws(() => run('report.html', 'out.pdf'), /NODE_PATH/);
});

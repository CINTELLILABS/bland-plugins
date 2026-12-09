'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

function escapeHtml(value) {
  if (typeof value !== 'string' && typeof value !== 'number') throw new Error('Expected text or a number.');
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;'
  })[ch]);
}

function numberLabel(n) {
  return String(n).padStart(2, '0');
}

function runBuilder(build) {
  try {
    const { values, positionals } = parseArgs({
      options: { output: { type: 'string' }, force: { type: 'boolean' } },
      allowPositionals: true
    });
    if (!values.output || positionals.length !== 1) throw new Error('Usage: input.json --output output.html [--force]');
    const output = path.resolve(values.output);
    const content = build(JSON.parse(fs.readFileSync(positionals[0], 'utf8')));
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, content, { flag: values.force ? 'w' : 'wx' });
    console.log('Built ' + output);
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Output exists. Use --force for an intentional revision.' : error.message);
    process.exitCode = 1;
  }
}

module.exports = { escapeHtml, numberLabel, runBuilder };

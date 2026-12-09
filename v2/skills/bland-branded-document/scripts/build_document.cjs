#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { escapeHtml, numberLabel, runBuilder } = require('./builder.cjs');
const asset = name => fs.readFileSync(path.join(__dirname, '../assets', name), 'utf8');

function text(value, { label = false } = {}) {
  if (Array.isArray(value)) return value.map(part => text(part, { label })).join('');
  if (value && typeof value === 'object' && Object.keys(value).sort().join(',') === 'text,url') {
    if (label) return text(value.text, { label: true });
    let url;
    try { url = new URL(value.url); } catch { throw new Error('Links need an http, https, or mailto URL'); }
    if (typeof value.url !== 'string' || !['http:', 'https:', 'mailto:'].includes(url.protocol)) {
      throw new Error('Links need an http, https, or mailto URL');
    }
    return `<a href="${escapeHtml(value.url)}">${text(value.text)}</a>`;
  }
  return label ? escapeHtml(value) : escapeHtml(value).replaceAll('\n', '<br>');
}

const paragraphs = values => values.map(value => `<p>${text(value)}</p>`).join('');

function block(item) {
  switch (item.type) {
    case 'paragraph':
      return `<p${item.lead ? ' class="terms-intro"' : ''}>${text(item.text)}</p>`;
    case 'section':
      return `<section${item.rule ? ' class="section"' : ''}><h2>${text(item.title)}</h2>${paragraphs(item.paragraphs)}</section>`;
    case 'numbered': {
      const rows = item.items.map((row, i) => `<div class="product"><span class="index">${text(row.number ?? numberLabel(i + 1))}</span><div><h3>${text(row.title)}</h3>${paragraphs(row.paragraphs)}</div></div>`);
      return `<section class="section context"><h2>${text(item.title)}</h2>${rows.join('')}</section>`;
    }
    case 'deadline': {
      const note = item.note ? `<small>${text(item.note)}</small>` : '';
      return `<div class="deadline"><span class="label">${text(item.label)}</span><div><strong>${text(item.value)}</strong>${note}</div></div>`;
    }
    case 'metrics': {
      if (!Array.isArray(item.items) || item.items.length !== 2) throw new Error('The metrics layout requires exactly two items');
      const rows = item.items.map(row => {
        const qualifier = row.qualifier ? `<span class="minimum">${text(row.qualifier)}</span>` : '';
        return `<section class="requirement"><div class="metric">${text(row.value)}${qualifier}</div><h3>${text(row.title)}</h3><p>${text(row.text)}</p></section>`;
      });
      return `<div class="requirements">${rows.join('')}</div>`;
    }
    case 'rows': {
      const rows = item.items.map(row => `<div class="feedback-item"><h3>${text(row.title)}</h3><p>${text(row.text)}</p></div>`);
      return `<section class="feedback"><h2>${text(item.title)}</h2>${rows.join('')}</section>`;
    }
    default: throw new Error('Unsupported block type: ' + item.type);
  }
}

function build(data) {
  if (!Array.isArray(data.pages) || !data.pages.length) throw new Error('Provide at least one page');
  const title = escapeHtml(data.title);
  const logo = asset('bland-logo.b64').trim();
  const pages = data.pages.map((page, i) => {
    const layout = page.layout ?? 'standard';
    if (!['standard', 'summary'].includes(layout)) throw new Error('Unknown page layout: ' + layout);
    const eyebrow = page.eyebrow ?? data.eyebrow;
    const eyebrowHtml = eyebrow ? `<p class="eyebrow">${text(eyebrow)}</p>` : '';
    const footer = `<footer><img src="data:image/png;base64,${logo}" alt="Bland"><span class="confidential">${text(data.footer ?? 'Confidential')}</span><span class="page-number">${numberLabel(i + 1)} / ${numberLabel(data.pages.length)}</span></footer>`;
    const label = `Page ${i + 1}: ${text(page.title, { label: true })}`;
    return `<article class="${layout === 'summary' ? 'page terms' : 'page'}" data-component="${label}"><div class="page-content">${eyebrowHtml}<h1>${text(page.title)}</h1>${page.blocks.map(block).join('')}</div>${footer}</article>`;
  });
  const css = asset('fonts.css') + asset('document.css');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bland | ${title}</title><style>${css}</style></head><body><main aria-label="${title}">${pages.join('')}</main></body></html>`;
}

if (require.main === module) runBuilder(build);
module.exports = { build };

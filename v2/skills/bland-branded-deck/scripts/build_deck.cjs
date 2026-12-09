#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { escapeHtml: esc, numberLabel, runBuilder } = require('../../bland-branded-document/scripts/builder.cjs');

const paragraph = (value, className = '') => `<p${className ? ` class="${className}"` : ''}>${esc(value)}</p>`;
const bullets = values => values?.length ? `<ul>${values.map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : '';
const reveal = build => build ? ' reveal pending" aria-hidden="true' : '';
const asset = name => fs.readFileSync(path.join(__dirname, '../assets', name), 'utf8');
const brandAsset = name => fs.readFileSync(path.join(__dirname, '../../bland-branded-document/assets', name), 'utf8');

function loopContent(slide, index, attrs) {
  const paths = ['M720 51 Q790 58 830 80', 'M980 202 Q1002 224 980 244', 'M793 355 Q764 378 722 383', 'M398 383 Q353 377 327 355', 'M140 244 Q118 222 140 203', 'M290 80 Q335 57 398 51'];
  const arrows = paths.map((d, i) => `<path${slide.build ? ` class="loop-link pending" data-loop-at="${Math.min(i + 2, 6)}"` : ''} d="${d}"/>`).join('');
  const svg = `<svg class="loop-arrows" viewBox="0 0 1120 425" aria-hidden="true"><defs><marker id="loop-arrow-${index}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#bdbdb8"/></marker></defs><g fill="none" stroke="#c9c9c3" stroke-width="1.5" marker-end="url(#loop-arrow-${index})">${arrows}</g></svg>`;
  const nodes = slide.items.map((item, i) => `<article class="loop-node loop-step-${i + 1}${attrs}"><h3><span class="num">${numberLabel(i + 1)}</span>${esc(item.title)}</h3>${paragraph(item.text ?? '')}</article>`);
  const center = slide.center ?? {};
  return `<div class="body loop" aria-label="Six-step loop, clockwise from the top">${svg}${nodes.join('')}<p class="loop-center">${esc(center.title ?? slide.title)}<span>${esc(center.subtitle ?? '')}</span></p></div>`;
}

function slideBody(slide, layout, index) {
  const attrs = reveal(slide.build);
  if (layout === 'title') return '';
  if (layout === 'body') {
    const rows = (slide.paragraphs ?? []).map(value => `<div class="text-block${attrs}">${paragraph(value)}</div>`);
    const list = slide.bullets?.length ? `<ul>${slide.bullets.map(value => `<li class="text-block${attrs}">${esc(value)}</li>`).join('')}</ul>` : '';
    return `<div class="body text-body">${rows.join('')}${list}</div>`;
  }
  const { items } = slide;
  if (!Array.isArray(items) || !items.length) throw new Error(layout + ' requires a nonempty items list');
  if (layout === 'columns') {
    if (items.length > 3) throw new Error('columns supports one to three items');
    const rows = items.map((item, i) => `<article class="pillar${attrs}"><span class="num">${numberLabel(i + 1)}</span><h3>${esc(item.title)}</h3>${item.promise ? paragraph(item.promise, 'promise') : ''}${item.text ? paragraph(item.text) : ''}${bullets(item.bullets)}</article>`);
    return `<div class="body columns${slide.detail ? ' detail-columns' : ''}" style="grid-template-columns:repeat(${items.length},1fr)">${rows.join('')}</div>`;
  }
  if (layout === 'grid') {
    if (items.length > 6) throw new Error('grid supports up to six items; split dense material across slides');
    const rows = items.map((item, i) => `<article class="entry${attrs}"><span class="num">${numberLabel(i + 1)}</span><div><h3>${esc(item.title)}</h3>${paragraph(item.text ?? '')}</div></article>`);
    return `<div class="body item-grid">${rows.join('')}</div>`;
  }
  if (items.length !== 6) throw new Error('loop requires exactly six steps');
  return loopContent(slide, index, attrs);
}

function renderSlide(slide, index, logo, footer) {
  let layout = slide.layout ?? 'body';
  let summary = '';
  if (layout === 'summary') {
    if (typeof slide.customer_safe !== 'boolean') throw new Error('Summary slides require customer_safe set to true or false');
    const status = slide.customer_safe ? 'This deck is safe for use with customers.' : 'Internal only. This deck is not safe for use with customers.';
    summary = `<div class="summary-header" data-audience="${slide.customer_safe ? 'customer' : 'internal'}"><strong class="summary-chip">At a Glance</strong><div><strong>${status}</strong><p>You can remove this slide before presenting.</p></div></div>`;
    layout = 'columns';
  }
  const classes = { title: 'cover', columns: 'overview', grid: '', body: '', loop: 'loop-slide' };
  if (!Object.hasOwn(classes, layout)) throw new Error('Unknown layout: ' + layout);
  if (layout === 'title' && slide.build) throw new Error('Title slides do not have builds');
  const title = esc(slide.title), heading = layout === 'title' ? 'h1' : 'h2';
  const label = esc(slide.build_label ?? (layout === 'loop' ? 'step' : 'item'));
  const eyebrow = slide.eyebrow ? paragraph(slide.eyebrow, 'eyebrow') : '';
  const intro = slide.subtitle ? paragraph(slide.subtitle, 'intro') : '';
  return `<section class="slide ${classes[layout]}${summary ? ' summary-slide' : ''}" data-label="${title}" data-build-label="${label}" aria-labelledby="title-${index}">${summary}${eyebrow}<${heading} id="title-${index}">${title}</${heading}>${intro}${slideBody(slide, layout, index)}<footer><img class="logo" src="${logo}" alt="Bland"><span class="confidential">${esc(footer)}</span><span class="pg"></span></footer></section>`;
}

function build(data) {
  if (!Array.isArray(data.slides) || !data.slides.length) throw new Error('slides must be a nonempty list');
  const logo = 'data:image/png;base64,' + brandAsset('bland-logo.b64').trim();
  const values = {
    DOCUMENT_TITLE: esc(data.title ?? data.slides[0].title),
    SLIDES: data.slides.map((slide, i) => renderSlide(slide, i + 1, logo, data.footer ?? 'Confidential')).join('\n'),
    NAVIGATION: '<script>\n' + asset('navigation.js') + '\n</script>',
    FONTS: brandAsset('fonts.css')
  };
  return asset('master.html').replace(/@@(DOCUMENT_TITLE|SLIDES|NAVIGATION|FONTS)@@/g, (_, key) => values[key]);
}

if (require.main === module) runBuilder(build);
module.exports = { build };

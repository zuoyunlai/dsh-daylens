/* dsh-habit Client half: right-sidebar "电脑习惯" panel. No build step; loaded by the DSH client module loader. */
window.__ModuleLoader__.load({
  id: 'dsh-habit',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    const API = '/dsh-habit/api'
    const ROOT_CLASS = 'dsh-habit-root'

    /* ------------------------------------------------------------------
     * Design tokens. Every colour resolves through the host CSS variables so
     * the panel inherits the DSH light/dark theme. Each usage carries a neutral
     * fallback, and `color-mix` tints are always written *after* a plain
     * fallback declaration, so engines without color-mix keep the fallback.
     * ------------------------------------------------------------------ */
    const C = {
      primary: 'var(--dsw-alias-label-primary, #1f2328)',
      secondary: 'var(--dsw-alias-label-secondary, #5b6472)',
      tertiary: 'var(--dsw-alias-label-tertiary, #8b95a3)',
      brand: 'var(--dsw-alias-brand-primary, #2f6fed)',
      border: 'var(--dsw-alias-border-l1, #e3e6ea)',
      borderStrong: 'var(--dsw-alias-border-l2, #cfd4da)',
      layer1: 'var(--dsw-alias-bg-layer-1, transparent)',
      layer2: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.08))',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,0.12))',
      error: 'var(--dsw-alias-label-error, #d9534f)',
      warn: 'var(--dsw-alias-state-warn-primary, #b7791f)',
      onBrand: 'var(--dsw-alias-label-on-color, #ffffff)',
      mono: 'var(--dsw-font-markdown-code-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)',
    }

    /* Scoped stylesheet. Every selector is bound to .dsh-habit-root, so the
     * host UI is never touched. The tag is rendered inside the panel and is
     * therefore removed together with it. */
    const CSS = [
      '.dsh-habit-root{',
      '--dsh-h-primary:var(--dsw-alias-label-primary,#1f2328);',
      '--dsh-h-secondary:var(--dsw-alias-label-secondary,#5b6472);',
      '--dsh-h-tertiary:var(--dsw-alias-label-tertiary,#8b95a3);',
      '--dsh-h-brand:var(--dsw-alias-brand-primary,#2f6fed);',
      '--dsh-h-border:var(--dsw-alias-border-l1,#e3e6ea);',
      '--dsh-h-border-strong:var(--dsw-alias-border-l2,#cfd4da);',
      '--dsh-h-hover:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,0.12));',
      '--dsh-h-panel:var(--dsw-alias-bg-layer-1,transparent);',
      '--dsh-h-sunken:var(--dsw-alias-bg-layer-2,rgba(127,127,127,0.08));',
      '--dsh-h-error:var(--dsw-alias-label-error,#d9534f);',
      '--dsh-h-warn:var(--dsw-alias-state-warn-primary,#b7791f);',
      '--dsh-h-on-brand:var(--dsw-alias-label-on-color,#ffffff);',
      '--dsh-h-mono:var(--dsw-font-markdown-code-font-family,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);',
      'height:100%;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;',
      'padding:14px 16px 34px;display:flex;flex-direction:column;gap:0;',
      'font-size:12.5px;line-height:1.6;color:var(--dsh-h-primary);',
      'font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;}',
      '.dsh-habit-root *{box-sizing:border-box}',
      '.dsh-habit-root > *{flex-shrink:0}',
      '.dsh-habit-root h2,.dsh-habit-root h3,.dsh-habit-root p{margin:0}',
      '.dsh-habit-root button{font:inherit;color:inherit;letter-spacing:inherit}',
      '.dsh-habit-root :focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:2px;border-radius:6px}',
      '.dsh-h-wrap{min-width:0;overflow-wrap:anywhere}',
      '.dsh-h-faint{color:var(--dsh-h-tertiary);font-size:11px;line-height:1.6;overflow-wrap:anywhere}',
      /* header */
      '.dsh-h-header{display:flex;align-items:center;gap:10px;justify-content:space-between;min-width:0}',
      '.dsh-h-brand{display:flex;align-items:center;gap:10px;min-width:0}',
      '.dsh-h-mark{width:30px;height:30px;flex:none;border-radius:9px;display:flex;align-items:center;justify-content:center;',
      'color:var(--dsh-h-brand);background:var(--dsh-h-sunken);',
      'background:color-mix(in srgb,var(--dsh-h-brand) 14%,transparent);',
      'border:1px solid var(--dsh-h-border)}',
      '.dsh-h-title{font-size:15px;font-weight:650;letter-spacing:.02em;line-height:1.25}',
      '.dsh-h-head-actions{display:flex;align-items:center;gap:6px;flex:none}',
      '.dsh-h-pill{display:inline-flex;align-items:center;gap:6px;padding:1px 9px 1px 8px;border-radius:999px;font-size:11px;',
      'line-height:1.8;white-space:nowrap;border:1px solid var(--dsh-h-border);color:var(--dsh-h-secondary);',
      'background:var(--dsh-h-panel);background:color-mix(in srgb,var(--dsh-h-secondary) 8%,transparent)}',
      '.dsh-h-pill[data-tone="ok"]{color:var(--dsh-h-brand)}',
      '.dsh-h-pill[data-tone="warn"]{color:var(--dsh-h-warn)}',
      '.dsh-h-pill[data-tone="error"]{color:var(--dsh-h-error)}',
      '.dsh-h-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}',
      /* buttons */
      '.dsh-h-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:4px 10px;font-size:12px;',
      'line-height:1.6;border-radius:7px;border:1px solid var(--dsh-h-border);background:var(--dsh-h-panel);',
      'color:var(--dsh-h-primary);cursor:pointer;white-space:nowrap;',
      'transition:background-color .12s ease,border-color .12s ease,color .12s ease}',
      '.dsh-h-btn:hover:not(:disabled){background:var(--dsh-h-hover);border-color:var(--dsh-h-border-strong)}',
      '.dsh-h-btn:disabled{opacity:.45;cursor:not-allowed}',
      '.dsh-h-btn[data-variant="primary"]{background:var(--dsh-h-brand);border-color:transparent;',
      'color:var(--dsh-h-on-brand);font-weight:600}',
      '.dsh-h-btn[data-variant="primary"]:hover:not(:disabled){background:var(--dsh-h-brand);',
      'background:color-mix(in srgb,var(--dsh-h-brand) 86%,#000)}',
      '.dsh-h-btn[data-variant="quiet"]{border-color:transparent;background:transparent;color:var(--dsh-h-secondary);padding:2px 6px}',
      '.dsh-h-btn[data-variant="quiet"]:hover:not(:disabled){background:var(--dsh-h-hover);color:var(--dsh-h-primary)}',
      '.dsh-h-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:none;',
      'border-radius:7px;border:1px solid var(--dsh-h-border);background:var(--dsh-h-panel);color:var(--dsh-h-secondary);',
      'cursor:pointer;padding:0;transition:background-color .12s ease,border-color .12s ease,color .12s ease}',
      '.dsh-h-icon-btn:hover:not(:disabled){background:var(--dsh-h-hover);border-color:var(--dsh-h-border-strong);color:var(--dsh-h-primary)}',
      '.dsh-h-icon-btn:disabled{opacity:.35;cursor:not-allowed}',
      /* date bar */
      '.dsh-h-date-row{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;margin-top:12px}',
      '.dsh-h-datebar{display:inline-flex;align-items:stretch;border:1px solid var(--dsh-h-border);border-radius:9px;',
      'overflow:hidden;background:var(--dsh-h-panel);max-width:100%}',
      '.dsh-h-datebar>button{display:flex;align-items:center;justify-content:center;width:30px;flex:none;border:none;',
      'background:transparent;color:var(--dsh-h-secondary);cursor:pointer;padding:0;',
      'transition:background-color .12s ease,color .12s ease}',
      '.dsh-h-datebar>button:hover:not(:disabled){background:var(--dsh-h-hover);color:var(--dsh-h-primary)}',
      '.dsh-h-datebar>button:disabled{opacity:.3;cursor:not-allowed}',
      '.dsh-h-date-select{border:none;border-left:1px solid var(--dsh-h-border);border-right:1px solid var(--dsh-h-border);',
      'background:transparent;color:var(--dsh-h-primary);font-size:12px;padding:5px 8px;min-width:0;flex:1 1 auto;',
      'max-width:100%;cursor:pointer;text-align:center;font-family:inherit}',
      /* banners */
      '.dsh-h-banner{border:1px solid var(--dsh-h-border);border-radius:8px;padding:7px 10px;font-size:12px;',
      'background:var(--dsh-h-panel);color:var(--dsh-h-primary);overflow-wrap:anywhere;line-height:1.6}',
      '.dsh-h-banner[data-tone="error"]{border-color:var(--dsh-h-error);',
      'border-color:color-mix(in srgb,var(--dsh-h-error) 45%,var(--dsh-h-border));color:var(--dsh-h-error);',
      'background:color-mix(in srgb,var(--dsh-h-error) 7%,transparent)}',
      '.dsh-h-empty{border:1px solid var(--dsh-h-border);border-radius:9px;padding:9px 11px;background:var(--dsh-h-panel);',
      'color:var(--dsh-h-secondary);display:flex;flex-direction:column;gap:3px;font-size:12px;line-height:1.6}',
      /* stat readouts */
      '.dsh-h-stats{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--dsh-h-border);border-radius:10px;',
      'overflow:hidden;background:var(--dsh-h-panel);margin-top:14px;flex:none}',
      '.dsh-h-stat{padding:9px 12px 10px;min-width:0}',
      '.dsh-h-stat:nth-child(2n){border-left:1px solid var(--dsh-h-border)}',
      '.dsh-h-stat:nth-child(n+3){border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-stat-label{font-size:11px;color:var(--dsh-h-secondary);line-height:1.4}',
      '.dsh-h-stat-value{font-size:19px;font-weight:600;letter-spacing:-.01em;line-height:1.25;margin-top:3px;',
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-h-stat-sub{font-size:11px;color:var(--dsh-h-tertiary);margin-top:1px;white-space:nowrap;',
      'overflow:hidden;text-overflow:ellipsis}',
      /* weekly trend */
      '.dsh-h-trend{display:flex;align-items:flex-end;gap:8px;height:76px;padding:4px 2px 0}',
      '.dsh-h-trend-col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%;justify-content:flex-end}',
      '.dsh-h-trend-track{width:100%;max-width:24px;flex:1;min-height:0;display:flex;align-items:flex-end;background:var(--dsh-h-sunken);border-radius:4px;overflow:hidden}',
      '.dsh-h-trend-fill{width:100%;background:var(--dsh-h-brand);border-radius:4px 4px 0 0;opacity:.85;min-height:2px}',
      '.dsh-h-trend-fill.is-empty{background:var(--dsh-h-border-strong);opacity:.5}',
      '.dsh-h-trend-day{font-size:10px;color:var(--dsh-h-tertiary);white-space:nowrap}',
      '.dsh-h-trend-day.is-active{color:var(--dsh-h-brand);font-weight:600}',
      '.dsh-h-trend-summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px}',
      '.dsh-h-trend-total{font-weight:600}',
      /* experiment feedback card */
      '.dsh-h-expcard{border:1px solid var(--dsh-h-border);border-left:2px solid var(--dsh-h-brand);border-radius:0 8px 8px 0;',
      'padding:9px 11px;background:var(--dsh-h-sunken);display:flex;flex-direction:column;gap:8px;margin-top:14px}',
      '.dsh-h-expcard-label{font-size:11px;font-weight:700;color:var(--dsh-h-brand)}',
      '.dsh-h-expcard-item{display:flex;flex-direction:column;gap:5px}',
      '.dsh-h-expcard-text{font-size:13px;line-height:1.6;overflow-wrap:anywhere}',
  /* self portrait */
  '.dsh-h-portrait{display:flex;flex-direction:column;gap:10px;min-width:0}',
  '.dsh-h-portrait > .dsh-h-empty{flex:none}',
  '.dsh-h-rhythm{display:flex;align-items:flex-end;gap:2px;height:58px;margin-top:4px}',
  '.dsh-h-rhythm-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px}',
  '.dsh-h-rhythm-track{width:100%;flex:1;min-height:0;display:flex;align-items:flex-end;background:var(--dsh-h-sunken);border-radius:2px;overflow:hidden}',
  '.dsh-h-rhythm-fill{width:100%;background:var(--dsh-h-brand);border-radius:2px 2px 0 0;opacity:.85;min-height:0}',
  '.dsh-h-rhythm-fill.is-night{background:var(--dsh-h-warn,#e7b56a)}',
  '.dsh-h-rhythm-tick{font-size:9px;line-height:10px;height:10px;color:var(--dsh-h-tertiary);white-space:nowrap}',
  '.dsh-h-portrait-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:4px}',
  '.dsh-h-portrait-row{display:flex;flex-direction:column;gap:2px;min-width:0}',
  '.dsh-h-portrait-head{display:flex;justify-content:space-between;gap:8px;font-size:12px;line-height:1.5}',
  '.dsh-h-portrait-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.dsh-h-portrait-val{flex:none;color:var(--dsh-h-tertiary)}',
  '.dsh-h-portrait-bar{height:4px;border-radius:2px;background:var(--dsh-h-sunken);overflow:hidden}',
  '.dsh-h-portrait-bar-fill{height:100%;background:var(--dsh-h-brand);border-radius:2px;opacity:.8}',
      /* sections */
      '.dsh-h-section{display:flex;flex-direction:column;gap:9px;min-width:0;padding-top:16px;margin-top:16px;',
      'border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-section-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}',
      '.dsh-h-section-title{font-size:12.5px;font-weight:650;letter-spacing:.01em;line-height:1.4}',
      '.dsh-h-section-meta{font-size:11px;color:var(--dsh-h-tertiary);white-space:nowrap}',
      '.dsh-h-section-right{display:flex;align-items:center;gap:8px;flex:none}',
      /* bar lists */
      '.dsh-h-bars{display:flex;flex-direction:column;gap:8px}',
      '.dsh-h-bar{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.dsh-h-bar-line{display:flex;align-items:baseline;gap:8px;min-width:0}',
      '.dsh-h-bar-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-bar-meta{margin-left:auto;flex:none;color:var(--dsh-h-secondary);font-size:11.5px;white-space:nowrap}',
      '.dsh-h-track{height:3px;border-radius:999px;background:var(--dsh-h-border);overflow:hidden}',
      '.dsh-h-fill{height:100%;border-radius:999px;background:var(--dsh-h-brand);',
      'transition:width .4s cubic-bezier(.2,.7,.3,1)}',
      '.dsh-h-tag{flex:none;display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;font-size:10.5px;',
      'line-height:1.75;border:1px solid var(--dsh-h-border);color:var(--dsh-h-tertiary);white-space:nowrap}',
      '.dsh-h-tag[data-tone="warn"]{color:var(--dsh-h-warn);border-color:var(--dsh-h-border);',
      'border-color:color-mix(in srgb,var(--dsh-h-warn) 40%,var(--dsh-h-border))}',
      /* activity segments */
      '.dsh-h-segs{display:flex;flex-direction:column;gap:9px}',
      '.dsh-h-seg{display:flex;gap:10px;min-width:0}',
      '.dsh-h-seg-time{flex:none;width:72px;font-size:11.5px;color:var(--dsh-h-secondary);padding-top:1px}',
      '.dsh-h-seg-body{min-width:0;flex:1}',
      '.dsh-h-seg-head{display:flex;gap:8px;align-items:baseline;min-width:0}',
      '.dsh-h-seg-app{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-seg-dur{margin-left:auto;flex:none;color:var(--dsh-h-secondary);font-size:11.5px;white-space:nowrap}',
      '.dsh-h-seg-title{color:var(--dsh-h-tertiary);font-size:11.5px;line-height:1.5;overflow-wrap:anywhere;margin-top:1px;',
      'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      /* report */
      '.dsh-h-summary{font-size:13px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.dsh-h-sug{border:1px solid var(--dsh-h-border);border-radius:9px;padding:9px 11px;background:var(--dsh-h-panel);',
      'display:flex;flex-direction:column;gap:5px}',
      '.dsh-h-sug-head{display:flex;gap:8px;align-items:flex-start}',
      '.dsh-h-sug-index{flex:none;width:18px;height:18px;border-radius:5px;display:inline-flex;align-items:center;',
      'justify-content:center;font-size:11px;font-weight:700;line-height:1;color:var(--dsh-h-brand);margin-top:1px;',
      'background:var(--dsh-h-sunken);background:color-mix(in srgb,var(--dsh-h-brand) 14%,transparent);',
      'border:1px solid var(--dsh-h-border);border-color:color-mix(in srgb,var(--dsh-h-brand) 28%,transparent)}',
      '.dsh-h-sug-title{font-weight:650;font-size:13px;line-height:1.5;overflow-wrap:anywhere;min-width:0}',
      '.dsh-h-sug-detail{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65}',
      '.dsh-h-evidence{font-size:11.5px;color:var(--dsh-h-secondary);background:var(--dsh-h-sunken);',
      'border-left:2px solid var(--dsh-h-border-strong);border-radius:0 6px 6px 0;padding:4px 8px;overflow-wrap:anywhere}',
      '.dsh-h-experiment{border:1px solid var(--dsh-h-border);border-left:2px solid var(--dsh-h-brand);',
      'border-radius:0 8px 8px 0;padding:8px 11px;background:var(--dsh-h-panel);',
      'background:color-mix(in srgb,var(--dsh-h-brand) 7%,transparent);display:flex;flex-direction:column;gap:3px}',
      '.dsh-h-experiment-label{font-size:11px;font-weight:700;color:var(--dsh-h-brand)}',
      '.dsh-h-report-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      /* code */
      '.dsh-h-code{font-family:var(--dsh-h-mono);font-size:11px;line-height:1.6;white-space:pre-wrap;',
      'overflow-wrap:anywhere;background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border);border-radius:8px;',
      'padding:9px 10px;margin:6px 0 0;max-height:300px;overflow:auto}',
      /* disclosure */
      '.dsh-h-details{margin-top:16px;padding-top:14px;border-top:1px solid var(--dsh-h-border);min-width:0}',
      '.dsh-h-details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;font-size:12.5px;',
      'font-weight:650;color:var(--dsh-h-primary);border-radius:6px;transition:color .12s ease}',
      '.dsh-h-details>summary::-webkit-details-marker{display:none}',
      '.dsh-h-details>summary::before{content:"";width:0;height:0;border-left:5px solid currentColor;',
      'border-top:4px solid transparent;border-bottom:4px solid transparent;opacity:.5;',
      'transition:transform .15s ease;flex:none}',
      '.dsh-h-details[open]>summary::before{transform:rotate(90deg)}',
      '.dsh-h-details>summary:hover{color:var(--dsh-h-brand)}',
      '.dsh-h-preview{border:1px solid var(--dsh-h-border);border-radius:10px;padding:9px 11px;background:var(--dsh-h-panel);',
      'margin-top:2px;min-width:0}',
      '.dsh-h-preview>summary{font-size:12px;font-weight:600}',
      '.dsh-h-preview-body{display:flex;flex-direction:column;gap:6px;margin-top:8px}',
      '.dsh-h-subdetails{margin-top:4px}',
      '.dsh-h-subdetails>summary{cursor:pointer;list-style:none;font-size:11.5px;color:var(--dsh-h-secondary);',
      'display:flex;align-items:center;gap:6px;border-radius:5px;transition:color .12s ease}',
      '.dsh-h-subdetails>summary::-webkit-details-marker{display:none}',
      '.dsh-h-subdetails>summary::before{content:"";width:0;height:0;border-left:4px solid currentColor;',
      'border-top:3px solid transparent;border-bottom:3px solid transparent;opacity:.5;flex:none;',
      'transition:transform .15s ease}',
      '.dsh-h-subdetails[open]>summary::before{transform:rotate(90deg)}',
      '.dsh-h-subdetails>summary:hover{color:var(--dsh-h-brand)}',
      /* settings */
      '.dsh-h-settings{display:flex;flex-direction:column;gap:0;margin-top:10px}',
      '.dsh-h-group{display:flex;flex-direction:column;gap:9px;padding:12px 0}',
      '.dsh-h-group+.dsh-h-group{border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-group-title{font-size:11px;font-weight:700;color:var(--dsh-h-tertiary);letter-spacing:.04em}',
      '.dsh-h-row{display:flex;align-items:flex-start;gap:12px;justify-content:space-between;min-width:0}',
      '.dsh-h-row-text{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}',
      '.dsh-h-row-title{font-size:12.5px;font-weight:600;line-height:1.5}',
      '.dsh-h-row-desc{font-size:11.5px;color:var(--dsh-h-secondary);line-height:1.55;overflow-wrap:anywhere}',
      '.dsh-h-switch-row{display:flex;align-items:flex-start;gap:12px;justify-content:space-between;cursor:pointer;min-width:0}',
      '.dsh-h-check{flex:none;margin:2px 0 0;width:14px;height:14px;accent-color:var(--dsh-h-brand);cursor:pointer}',
      '.dsh-h-check:disabled{cursor:not-allowed;opacity:.5}',
      '.dsh-h-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
      '.dsh-h-field-label{font-size:12px;font-weight:600;line-height:1.5}',
      '.dsh-h-field-hint{font-size:11px;color:var(--dsh-h-tertiary);line-height:1.6;overflow-wrap:anywhere}',
      '.dsh-h-input,.dsh-h-select,.dsh-h-textarea{width:100%;font-size:12px;line-height:1.6;color:var(--dsh-h-primary);',
      'background:var(--dsh-h-panel);border:1px solid var(--dsh-h-border-strong);border-radius:7px;padding:5px 8px;',
      'font-family:inherit;transition:border-color .12s ease,background-color .12s ease}',
      '.dsh-h-textarea{resize:vertical;min-height:62px}',
      '.dsh-h-mono-input{font-family:var(--dsh-h-mono);font-size:11px;line-height:1.55}',
      '.dsh-h-input:hover,.dsh-h-select:hover,.dsh-h-textarea:hover{border-color:var(--dsh-h-brand)}',
      '.dsh-h-input:focus,.dsh-h-select:focus,.dsh-h-textarea:focus{outline:none;border-color:var(--dsh-h-brand);',
      'box-shadow:0 0 0 3px color-mix(in srgb,var(--dsh-h-brand) 18%,transparent)}',
      '.dsh-h-input:disabled,.dsh-h-select:disabled,.dsh-h-textarea:disabled{opacity:.55;cursor:not-allowed}',
      '.dsh-h-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsh-h-actions--tight{padding-top:2px}',
      '.dsh-h-diag{font-size:11.5px;color:var(--dsh-h-warn);line-height:1.6;overflow-wrap:anywhere}',
      '.dsh-h-foot{font-size:11px;color:var(--dsh-h-tertiary);line-height:1.7;overflow-wrap:anywhere}',
      '.dsh-h-foot-path{overflow-wrap:anywhere}',
      '@media (prefers-reduced-motion:reduce){.dsh-habit-root *{transition-duration:.01ms!important;animation-duration:.01ms!important}}',
    ].join('\n')

    function HabitIcon(props) {
      const size = (props && props.size) || 16
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block', flexShrink: 0 } },
        h('rect', { x: 3.2, y: 13.2, width: 2.6, height: 6.2, rx: 1, fill: 'currentColor', opacity: 0.65 }),
        h('rect', { x: 7.6, y: 10, width: 2.6, height: 9.4, rx: 1, fill: 'currentColor', opacity: 0.8 }),
        h('rect', { x: 12, y: 6.4, width: 2.6, height: 13, rx: 1, fill: 'currentColor' }),
        h('rect', { x: 16.4, y: 11, width: 2.6, height: 8.4, rx: 1, fill: 'currentColor', opacity: 0.75 }),
        h('path', { d: 'M2.6 6.2h4.2l1.8-2.6 2.4 5.6 2-3.6h6.8', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    function RefreshIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M20 11a8 8 0 1 0-2.3 6.3', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', fill: 'none' }),
        h('path', { d: 'M20 4v7h-7', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }),
      )
    }

    function ChevronIcon(props) {
      const dir = props && props.dir === 'left' ? 'left' : 'right'
      const path = dir === 'left' ? 'M14.5 6 8.5 12l6 6' : 'M9.5 6l6 6-6 6'
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: path, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    async function request(path, options) {
      let response
      try {
        response = await fetch(API + path, Object.assign({ cache: 'no-store' }, options || {}))
      } catch (e) {
        throw new Error('无法连接插件后端：' + ((e && e.message) || e))
      }
      let body = null
      try { body = await response.json() } catch (e) { body = null }
      if (!response.ok || (body && body.ok === false)) {
        throw new Error((body && body.error) || ('HTTP ' + response.status))
      }
      return body
    }
    function getOverview(date) {
      return request('/overview' + (date ? '?date=' + encodeURIComponent(date) : ''))
    }
    function postJson(path, body) {
      return request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) })
    }

    function fmtDur(ms) {
      const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000))
      if (totalSec < 60) return totalSec + ' 秒'
      const totalMin = Math.round(totalSec / 60)
      const hh = Math.floor(totalMin / 60)
      const mm = totalMin % 60
      if (hh === 0) return mm + ' 分钟'
      return mm === 0 ? hh + ' 小时' : hh + ' 小时 ' + mm + ' 分'
    }
    function fmtClock(ms) {
      if (!ms) return ''
      const d = new Date(ms)
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    }
    function fmtDateTime(ms) {
      if (!ms) return ''
      const d = new Date(Number(ms))
      if (Number.isNaN(d.getTime())) return ''
      return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + fmtClock(ms)
    }
    function fmtBytes(bytes) {
      const n = Number(bytes) || 0
      if (n < 1024) return n + ' B'
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
      return (n / 1024 / 1024).toFixed(1) + ' MB'
    }
    function addDayKey(key, delta) {
      const p = String(key).split('-').map(Number)
      const d = new Date(p[0], p[1] - 1, p[2] + delta)
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
    function splitLines(text) {
      return String(text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    }
    function escapeRegExp(value) {
      return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
    function parseJsonArrayText(text, label) {
      let value
      try { value = JSON.parse(String(text || '[]')) } catch (e) {
        throw new Error(label + ' JSON 解析失败：' + ((e && e.message) || e))
      }
      if (!Array.isArray(value)) throw new Error(label + ' 必须是 JSON 数组')
      return value
    }
    function parseAppAliasesText(text) {
      const out = []
      for (const line of splitLines(text)) {
        const idx = line.indexOf('=>')
        if (idx < 0) throw new Error('应用别名格式应为「原进程名 => 显示名」：' + line)
        const from = line.slice(0, idx).trim()
        const to = line.slice(idx + 2).trim()
        if (!from || !to) throw new Error('应用别名两侧都不能为空：' + line)
        out.push({ from, to })
      }
      return out
    }
    function pickDraft(settings) {
      const s = settings || {}
      return {
        enabled: s.enabled !== false,
        autoStart: s.autoStart !== false,
        autoAnalyze: s.autoAnalyze !== false,
        analysisTime: s.analysisTime || '22:00',
        redactLocalReports: s.redactLocalReports !== false,
        excludeAppsText: (Array.isArray(s.excludeApps) ? s.excludeApps : []).join('\n'),
        excludeTitleKeywordsText: (Array.isArray(s.excludeTitleKeywords) ? s.excludeTitleKeywords : []).join('\n'),
        aiTitleMode: s.aiTitleMode === 'none' ? 'none' : 'redacted',
        aiExcludeUncategorized: s.aiExcludeUncategorized === true,
        categoriesText: JSON.stringify(Array.isArray(s.categories) ? s.categories : [], null, 2),
        privacyRulesText: JSON.stringify(Array.isArray(s.privacyRules) ? s.privacyRules : [], null, 2),
        nightReminderEnabled: s.nightReminderEnabled === true,
        nightReminderTime: s.nightReminderTime || '23:00',
        nightReminderEnd: s.nightReminderEnd || '04:00',
        workBreakReminderEnabled: s.workBreakReminderEnabled === true,
        workBreakMinutes: Number.isFinite(Number(s.workBreakMinutes)) ? Number(s.workBreakMinutes) : 50,
        reminderQuietHoursEnabled: s.reminderQuietHoursEnabled === true,
        reminderQuietStart: s.reminderQuietStart || '00:30',
        reminderQuietEnd: s.reminderQuietEnd || '07:00',
        reminderMuteAppsText: (Array.isArray(s.reminderMuteApps) ? s.reminderMuteApps : []).join('\n'),
        reminderMutedUntil: Number(s.reminderMutedUntil) || 0,
        reportNotifyEnabled: s.reportNotifyEnabled === true,
        pauseUntil: Number(s.pauseUntil) || 0,
        appAliasesText: (Array.isArray(s.appAliases) ? s.appAliases : []).map((a) => (a && a.from ? a.from + ' => ' + a.to : '')).filter(Boolean).join('\n'),
        projectRulesText: JSON.stringify(Array.isArray(s.projectRules) ? s.projectRules : [], null, 2),
        agentToolsEnabled: s.agentToolsEnabled === true,
      }
    }
    function collectorStatus(ov) {
      const c = ov.collector || {}
      const s = ov.settings || {}
      if (s.enabled === false) return { text: '已暂停', tone: 'muted' }
      if (Number(s.pauseUntil) > (Number(ov.now) || Date.now())) return { text: '临时暂停', tone: 'muted' }
      if (!c.supported) return { text: '仅支持 Windows', tone: 'warn' }
      if (c.alive) return { text: '采集中', tone: 'ok' }
      if (c.sync && c.sync.ok === false) return { text: '采集器未启动', tone: 'error' }
      if (c.sync && c.sync.starting) return { text: '启动中…', tone: 'muted' }
      return { text: '等待心跳', tone: 'muted' }
    }
    function collectorDetail(ov) {
      const c = ov.collector || {}
      if (!c.supported) return '采集器目前只支持 Windows 桌面端。'
      if (ov.settings.enabled === false) return '采集已暂停：采集器已停止，开机自启已移除。'
      const pauseUntil = Number(ov.settings.pauseUntil) || 0
      if (pauseUntil > (Number(ov.now) || Date.now())) {
        return '采集已临时暂停至 ' + fmtDateTime(pauseUntil) + '；到时自动恢复（不停止采集器）。'
      }
      const bits = []
      if (c.alive) {
        bits.push('采集器运行中')
        if (Number.isFinite(c.heartbeatAgeMs)) bits.push('心跳 ' + Math.max(0, Math.round(c.heartbeatAgeMs / 1000)) + ' 秒前')
      } else if (c.sync && c.sync.ok === false) {
        bits.push('采集器未运行')
      } else {
        bits.push('采集器启动中')
      }
      bits.push(c.autostart ? '开机自启已开启' : '开机自启已关闭')
      return bits.join(' · ')
    }

    /* ---------------- presentational helpers ---------------- */

    function Button(props) {
      const variant = props.variant || 'default'
      return h('button', {
        type: 'button',
        className: 'dsh-h-btn',
        'data-variant': variant,
        onClick: props.onClick,
        disabled: Boolean(props.disabled),
        title: props.title || undefined,
        'aria-label': props.ariaLabel || undefined,
        style: props.style || undefined,
      }, props.children)
    }

    function Section(props) {
      return h('section', { className: 'dsh-h-section' },
        h('div', { className: 'dsh-h-section-head' },
          h('h3', { className: 'dsh-h-section-title' }, props.title),
          h('div', { className: 'dsh-h-section-right' },
            props.meta ? h('span', { className: 'dsh-h-section-meta' }, props.meta) : null,
            props.right || null,
          ),
        ),
        props.children,
      )
    }

    function SwitchRow(props) {
      return h('label', { className: 'dsh-h-switch-row' },
        h('span', { className: 'dsh-h-row-text' },
          h('span', { className: 'dsh-h-row-title' }, props.title),
          props.desc ? h('span', { className: 'dsh-h-row-desc' }, props.desc) : null,
        ),
        h('input', {
          type: 'checkbox',
          className: 'dsh-h-check',
          checked: Boolean(props.checked),
          disabled: Boolean(props.disabled),
          onChange: (e) => props.onChange(e.target.checked),
        }),
      )
    }

    /* Label + one control, bound with a generated id so screen readers and
     * click targets both work. `extra` holds secondary content (e.g. the
     * "restore defaults" button) that must not live inside the <label>. */
    function Field(props) {
      const id = React.useId()
      return h('div', { className: 'dsh-h-field' },
        h('label', { className: 'dsh-h-field-label', htmlFor: id }, props.label),
        React.cloneElement(props.control, { id: id }),
        props.extra || null,
        props.hint ? h('span', { className: 'dsh-h-field-hint' }, props.hint) : null,
      )
    }

    /* ---------------- header & date bar ---------------- */

    function Header(props) {
      const status = props.status
      return h('header', { className: 'dsh-h-header' },
        h('div', { className: 'dsh-h-brand' },
          h('span', { className: 'dsh-h-mark' }, h(HabitIcon, { size: 17 })),
          h('h2', { className: 'dsh-h-title' }, '电脑习惯'),
        ),
        h('div', { className: 'dsh-h-head-actions' },
          h('span', { className: 'dsh-h-pill', 'data-tone': status.tone },
            h('span', { className: 'dsh-h-dot' }),
            status.text,
          ),
          h('button', {
            type: 'button',
            className: 'dsh-h-icon-btn',
            title: '刷新',
            'aria-label': '刷新数据',
            onClick: props.onRefresh,
          }, h(RefreshIcon)),
        ),
      )
    }

    function DateBar(props) {
      const data = props.data
      const canGoNext = data.date < data.today
      return h('div', { className: 'dsh-h-date-row' },
        h('div', { className: 'dsh-h-datebar', role: 'group', 'aria-label': '日期切换' },
          h('button', {
            type: 'button', title: '前一天', 'aria-label': '前一天', onClick: props.onPrev,
          }, h(ChevronIcon, { dir: 'left' })),
          h('select', {
            className: 'dsh-h-date-select',
            value: data.date,
            'aria-label': '选择日期',
            onChange: (e) => props.onPick(e.target.value),
          }, props.dates.map((d) => h('option', { key: d, value: d }, d === data.today ? '今天 · ' + d.slice(5) : d))),
          h('button', {
            type: 'button', title: '后一天', 'aria-label': '后一天', disabled: !canGoNext, onClick: props.onNext,
          }, h(ChevronIcon, { dir: 'right' })),
        ),
        data.date !== data.today
          ? h('button', { type: 'button', className: 'dsh-h-btn', 'data-variant': 'quiet', onClick: props.onToday }, '回到今天')
          : null,
      )
    }

    /* ---------------- statistics ---------------- */

    function StatGrid(props) {
      const agg = props.agg || {}
      const focus = agg.focusBlocks && agg.focusBlocks[0]
      const tiles = [
        { label: '活跃时长', value: fmtDur(agg.activeMs), sub: null },
        { label: '应用切换', value: (agg.switches || 0) + ' 次', sub: agg.averageBlockMs ? '平均连续 ' + fmtDur(agg.averageBlockMs) : null },
        { label: '空闲 / 离开', value: fmtDur(agg.idleMs), sub: null },
        { label: '最长专注', value: focus ? fmtDur(focus.activeMs) : '—', sub: focus ? focus.app + ' ' + focus.period : null },
      ]
      return h('div', { className: 'dsh-h-stats' },
        tiles.map((t, i) => h('div', { className: 'dsh-h-stat', key: 'stat-' + i },
          h('div', { className: 'dsh-h-stat-label' }, t.label),
          h('div', { className: 'dsh-h-stat-value' }, t.value),
          t.sub ? h('div', { className: 'dsh-h-stat-sub', title: t.sub }, t.sub) : null,
        )),
      )
    }

    /* ---------------- bar lists ---------------- */

    function AppRows(props) {
      const apps = (props.apps || []).slice(0, 8)
      if (apps.length === 0) return h('div', { className: 'dsh-h-faint' }, '还没有应用记录。')
      return h('div', { className: 'dsh-h-bars' }, apps.map((a) => {
        const pct = Math.max(0, Math.min(100, Math.round((a.share || 0) * 100)))
        return h('div', { key: 'app-' + a.app, className: 'dsh-h-bar' },
          h('div', { className: 'dsh-h-bar-line' },
            h('span', { className: 'dsh-h-bar-name', title: a.app }, a.app),
            h('span', { className: 'dsh-h-bar-meta' }, fmtDur(a.activeMs) + ' · ' + pct + '%'),
          ),
          h('div', { className: 'dsh-h-track' },
            h('div', { className: 'dsh-h-fill', style: { width: Math.max(2, pct) + '%', opacity: 0.9 } }),
          ),
        )
      }))
    }

    function CategoryRows(props) {
      const list = (props.categories || []).slice(0, 8)
      if (list.length === 0) return h('div', { className: 'dsh-h-faint' }, '还没有分类统计。')
      return h('div', { className: 'dsh-h-bars' }, list.map((cat) => {
        const pct = Math.max(0, Math.min(100, Math.round((cat.share || 0) * 100)))
        return h('div', { key: 'cat-' + cat.name, className: 'dsh-h-bar' },
          h('div', { className: 'dsh-h-bar-line' },
            h('span', { className: 'dsh-h-bar-name', title: cat.name }, cat.name),
            cat.private ? h('span', { className: 'dsh-h-tag', 'data-tone': 'warn' }, '私有 · 不进 AI') : null,
            cat.uncategorized ? h('span', { className: 'dsh-h-tag' }, '可在设置里加规则') : null,
            h('span', { className: 'dsh-h-bar-meta' }, fmtDur(cat.activeMs) + ' · ' + pct + '%'),
          ),
          h('div', { className: 'dsh-h-track' },
            h('div', {
              className: 'dsh-h-fill',
              style: { width: Math.max(2, pct) + '%', opacity: 0.85, background: cat.private ? C.warn : C.brand },
            }),
          ),
        )
      }))
    }

    function TimelineRows(props) {
      const segs = (props.segments || []).slice().sort((a, b) => a.start - b.start)
      if (segs.length === 0) return h('div', { className: 'dsh-h-faint' }, '这一天还没有主要活动片段。')
      return h('div', { className: 'dsh-h-segs' }, segs.map((s, i) => h('div', { key: 'seg-' + s.start + '-' + i, className: 'dsh-h-seg' },
        h('div', { className: 'dsh-h-seg-time' }, s.period),
        h('div', { className: 'dsh-h-seg-body' },
          h('div', { className: 'dsh-h-seg-head' },
            h('span', { className: 'dsh-h-seg-app', title: s.app }, s.app),
            h('span', { className: 'dsh-h-seg-dur' }, fmtDur(s.activeMs)),
          ),
          s.title ? h('div', { className: 'dsh-h-seg-title', title: s.title }, s.title) : null,
        ),
      )))
    }

    /* ---------------- local weekly trend (no AI) ---------------- */

    function WeeklyTrend(props) {
      const weekly = props.weekly
      const days = weekly && Array.isArray(weekly.days) ? weekly.days : []
      if (!weekly || days.length === 0) return null
      const cur = weekly.current || {}
      const deltas = weekly.delta || {}
      const hasAny = Number(cur.daysWithData) > 0
      const max = Math.max(1, ...days.map((d) => Number(d.activeMs) || 0))
      const pct = deltas.activePct
      const deltaText = pct == null ? null : (pct === 0 ? '持平' : (pct > 0 ? '▲ ' : '▼ ') + Math.abs(pct) + '%')
      return h(Section, { title: '近 7 天趋势', meta: '本机 · 不含 AI' },
        !hasAny
          ? h('div', { className: 'dsh-h-faint' }, '最近 7 天还没有可用数据。')
          : h(React.Fragment, null,
              h('div', { className: 'dsh-h-trend' }, days.map((d) => {
                const height = Math.max(2, Math.round((Math.max(0, Number(d.activeMs) || 0) / max) * 100))
                const label = String(d.date || '').slice(5)
                return h('div', {
                  key: 'trend-' + d.date,
                  className: 'dsh-h-trend-col',
                  title: label + ' · ' + fmtDur(d.activeMs) + (d.switches ? ' · ' + d.switches + ' 次切换' : '') + (d.hasData ? '' : ' · 无数据'),
                },
                  h('div', { className: 'dsh-h-trend-track' }, h('div', { className: 'dsh-h-trend-fill' + (d.hasData ? '' : ' is-empty'), style: { height: d.hasData ? height + '%' : '2px' } })),
                  h('div', { className: 'dsh-h-trend-day' + (d.date === props.selectedDate ? ' is-active' : '') }, label),
                )
              })),
              h('div', { className: 'dsh-h-trend-summary' },
                h('span', { className: 'dsh-h-trend-total' }, '近 7 天 ' + fmtDur(cur.totalActiveMs || 0)),
                h('span', { style: { color: C.secondary } }, '日均 ' + fmtDur(cur.averageActiveMs || 0)),
                deltaText ? h('span', { style: { color: C.secondary } }, '较前 7 天 ' + deltaText) : null,
              ),
              weekly.busiestDay ? h('div', { className: 'dsh-h-faint' }, '最活跃：' + String(weekly.busiestDay.date).slice(5) + ' · ' + fmtDur(weekly.busiestDay.activeMs) + ' · ' + (weekly.busiestDay.switches || 0) + ' 次切换') : null,
              h('div', { className: 'dsh-h-faint' }, '基于每日聚合快照（raw 轮转后仍保留）；只在本机统计，不进入 AI。'),
            ),
      )
    }

    /* ---------------- experiment feedback card ---------------- */

    function ExperimentCard(props) {
      const due = props.experiments && Array.isArray(props.experiments.due) ? props.experiments.due : []
      if (due.length === 0) return null
      return h('div', { className: 'dsh-h-expcard' },
        h('div', { className: 'dsh-h-expcard-label' }, '小实验待反馈'),
        due.map((it) => h('div', { key: 'exp-' + it.id, className: 'dsh-h-expcard-item' },
          h('div', { className: 'dsh-h-faint' }, (it.targetDate === props.today ? '今天' : String(it.targetDate).slice(5)) + ' 的小实验 · 昨天日报里答应的'),
          h('div', { className: 'dsh-h-expcard-text' }, it.text),
          h('div', { className: 'dsh-h-actions' },
            h(Button, { variant: 'quiet', onClick: () => props.onResolve(it.id, 'tried'), disabled: Boolean(props.busy) }, '试了'),
            h(Button, { variant: 'quiet', onClick: () => props.onResolve(it.id, 'skipped'), disabled: Boolean(props.busy) }, '没试'),
            h(Button, { variant: 'quiet', onClick: () => props.onResolve(it.id, 'later'), disabled: Boolean(props.busy) }, '改天'),
          ),
        )),
      )
    }

    /* ---------------- AI report ---------------- */

    function ReportBlock(props) {
      const data = props.data
      const rep = data.report.report || {}
      const meta = data.report.meta || rep.meta || {}
      const suggestions = Array.isArray(rep.suggestions) ? rep.suggestions : []
      const focus = Array.isArray(rep.focusBlocks) ? rep.focusBlocks : []
      const distractions = Array.isArray(rep.distractions) ? rep.distractions : []
      const adopted = props.experiments && Array.isArray(props.experiments.recent)
        ? props.experiments.recent.find((it) => it.sourceDate === data.date)
        : null
      return h('div', { className: 'dsh-h-wrap', style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        h('div', { className: 'dsh-h-summary' }, rep.summary || ''),
        suggestions.map((s, i) => h('div', { key: 'sug-' + i, className: 'dsh-h-sug' },
          h('div', { className: 'dsh-h-sug-head' },
            h('span', { className: 'dsh-h-sug-index' }, String(i + 1)),
            h('span', { className: 'dsh-h-sug-title' }, s.title || ''),
          ),
          h('div', { className: 'dsh-h-sug-detail' }, s.detail || ''),
          s.evidence ? h('div', { className: 'dsh-h-evidence' }, '证据：' + s.evidence) : null,
        )),
        rep.tomorrowExperiment ? h('div', { className: 'dsh-h-experiment' },
          h('div', { className: 'dsh-h-experiment-label' }, '明天试一件事'),
          h('div', { className: 'dsh-h-wrap' }, rep.tomorrowExperiment),
          h('div', { className: 'dsh-h-actions', style: { marginTop: 4 } },
            adopted
              ? h('span', { className: 'dsh-h-faint' }, adopted.status === 'tried' ? '已反馈：试了'
                : adopted.status === 'skipped' ? '已反馈：没试'
                  : '已设为小实验（' + String(adopted.targetDate).slice(5) + ' 反馈）')
              : h(Button, {
                  variant: 'quiet',
                  onClick: () => props.onAdoptExperiment(rep.tomorrowExperiment),
                  disabled: Boolean(props.experimentBusy),
                }, data.date === data.today ? '设为明天的小实验' : '设为次日的小实验'),
          ),
        ) : null,
        (focus.length > 0 || distractions.length > 0 || data.report.markdown) ? h('details', {
          className: 'dsh-h-subdetails',
          open: Boolean(props.detailsOpen),
          onToggle: props.onToggleDetails,
        },
          h('summary', null, '专注时段、干扰与完整日报'),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 } },
            focus.length > 0 ? h('div', null,
              h('div', { className: 'dsh-h-row-title', style: { fontSize: 11.5, color: C.secondary, marginBottom: 3 } }, '专注时段'),
              focus.map((b, i) => h('div', { key: 'fb-' + i, className: 'dsh-h-wrap', style: { marginBottom: 3 } },
                h('span', null, b.period || '—'), ' · ', b.app || '—', b.minutes ? '（' + b.minutes + ' 分钟）' : '', b.note ? ' — ' + b.note : '')),
            ) : null,
            distractions.length > 0 ? h('div', null,
              h('div', { className: 'dsh-h-row-title', style: { fontSize: 11.5, color: C.secondary, marginBottom: 3 } }, '干扰与碎片'),
              distractions.map((d, i) => h('div', { key: 'ds-' + i, className: 'dsh-h-wrap', style: { marginBottom: 4 } },
                h('span', { style: { fontWeight: 600 } }, d.title || '—'), '：', d.evidence || '', d.impact ? ' → ' + d.impact : '')),
            ) : null,
            data.report.markdown ? h('details', { className: 'dsh-h-subdetails' },
              h('summary', null, 'Markdown 原文'),
              h('pre', { className: 'dsh-h-code' }, data.report.markdown),
            ) : null,
          ),
        ) : null,
        h('div', { className: 'dsh-h-report-foot' },
          h('span', { className: 'dsh-h-faint' }, [meta.generatedAt ? '生成于 ' + fmtClock(meta.generatedAt) : '', meta.model ? '模型 ' + meta.model : ''].filter(Boolean).join(' · ')),
          data.report.markdown ? h(Button, { onClick: props.onCopy, variant: 'quiet' }, props.copied ? '已复制' : '复制 Markdown') : null,
        ),
      )
    }

    /* ---------------- "what will be sent to the AI" preview ---------------- */

    function PreviewPanel(props) {
      const preview = props.preview
      return h('details', {
        className: 'dsh-h-preview',
        onToggle: (e) => {
          if (e.currentTarget && e.currentTarget.open && !preview && !props.previewLoading) props.onOpen()
        },
      },
        h('summary', null, '查看将发送给 AI 的数据'),
        h('div', { className: 'dsh-h-preview-body' },
          props.previewLoading ? h('div', { className: 'dsh-h-faint' }, '读取中…') : null,
          props.previewError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '预览失败：' + props.previewError) : null,
          preview ? h('div', null,
            h('div', { className: 'dsh-h-faint' }, '日期 ' + preview.date + ' · 完整提示词共 ' + preview.chars + ' 字符（与「立即分析」使用同一个构建函数，预览不会调用模型）'),
            h('div', { className: 'dsh-h-actions dsh-h-actions--tight', style: { marginTop: 6 } },
              h(Button, { onClick: props.onReload, variant: 'quiet' }, '重新读取预览'),
            ),
            h('pre', { className: 'dsh-h-code' }, JSON.stringify(preview.payload, null, 2)),
            h('details', { className: 'dsh-h-subdetails' },
              h('summary', null, '完整提示词'),
              h('pre', { className: 'dsh-h-code' }, preview.prompt || ''),
            ),
          ) : (!props.previewLoading && !props.previewError
            ? h('div', { className: 'dsh-h-actions dsh-h-actions--tight' },
                h(Button, { onClick: props.onOpen, variant: 'quiet' }, '读取预览'),
                h('span', { className: 'dsh-h-faint' }, '内容按当前隐私设置实时生成，不会调用模型。'),
              )
            : null),
        ),
      )
    }

    function ReportSection(props) {
      const { reportData, analyzing, hasEnough, liveError } = props
      return h(Section, {
        title: 'AI 日报与建议',
        right: h(Button, {
          variant: 'primary',
          onClick: props.onAnalyze,
          disabled: analyzing || !hasEnough,
          title: hasEnough ? '' : '这一天的活跃记录不足 1 分钟，无法分析',
        }, analyzing ? '分析中…' : reportData ? '重新分析' : '立即分析'),
      },
        analyzing ? h('div', { className: 'dsh-h-faint' }, '模型正在阅读这一天的统计上下文（按你的隐私设置生成），通常需要几十秒…') : null,
        (!analyzing && !reportData) ? (
          liveError
            ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                h('div', null, '自动/上次分析失败：' + liveError),
                hasEnough ? h('div', null, h(Button, { onClick: props.onAnalyze }, '重试分析')) : null,
              )
            : h('div', { className: 'dsh-h-empty' },
                h('div', null, hasEnough ? (props.data.date === props.data.today ? '今天还没有日报。' : '这一天还没有日报。') : '这一天还没有可分析的活跃记录。'),
                h('div', { className: 'dsh-h-faint' }, props.settings.autoAnalyze
                  ? '每天 ' + props.settings.analysisTime + ' 自动生成；现在也可以点右上角“立即分析”。'
                  : '自动分析已关闭；需要时点右上角“立即分析”。'),
              )
        ) : null,
        (reportData && liveError) ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '重新分析失败，下面是上一次的日报：' + liveError) : null,
        reportData ? h(ReportBlock, {
          data: props.data,
          detailsOpen: props.detailsOpen,
          onToggleDetails: props.onToggleDetails,
          onCopy: props.onCopy,
          copied: props.copied,
          experiments: props.experiments,
          onAdoptExperiment: props.onAdoptExperiment,
          experimentBusy: props.experimentBusy,
        }) : null,
        h(PreviewPanel, {
          preview: props.preview,
          previewLoading: props.previewLoading,
          previewError: props.previewError,
          onOpen: props.onOpenPreview,
          onReload: props.onReloadPreview,
        }),
      )
    }

    /* ---------------- classification workbench ---------------- */

    function CategoryWorkbench(props) {
      const data = props.data
      const draft = props.draft
      const applyDraft = props.applyDraft
      const apps = data.aggregation && Array.isArray(data.aggregation.uncategorizedApps) ? data.aggregation.uncategorizedApps.slice(0, 6) : []
      const [selectedApp, setSelectedApp] = useState(apps.length ? apps[0].app : '')
      const [name, setName] = useState('')
      const [regex, setRegex] = useState(apps.length ? '^' + escapeRegExp(apps[0].app) + '$' : '')
      const [preview, setPreview] = useState(null)
      const [error, setError] = useState('')
      const [hint, setHint] = useState('')
      const [busy, setBusy] = useState(false)
      useEffect(() => {
        const list = data.aggregation && Array.isArray(data.aggregation.uncategorizedApps) ? data.aggregation.uncategorizedApps.slice(0, 6) : []
        if (list.length === 0) { setSelectedApp(''); setRegex(''); setPreview(null); return }
        if (!list.some((a) => a.app === selectedApp)) {
          setSelectedApp(list[0].app)
          setRegex('^' + escapeRegExp(list[0].app) + '$')
          setPreview(null)
        }
      }, [data.date, apps.length])
      if (apps.length === 0) {
        return h('div', { className: 'dsh-h-faint' }, '今天没有未分类活动（按当前规则）——无需补充规则。')
      }
      const uncat = (data.aggregation.categories || []).find((c) => c.uncategorized)
      const uncatMs = uncat ? uncat.activeMs : 0
      const uncatShare = uncat ? uncat.share : 0
      const currentApps = data.aggregation.uncategorizedApps.slice(0, 6)
      function selectApp(app) {
        setSelectedApp(app)
        setRegex('^' + escapeRegExp(app) + '$')
        setPreview(null); setError(''); setHint('')
      }
      async function handlePreview() {
        if (busy) return
        const cleanName = String(name || '').trim()
        const cleanRegex = String(regex || '').trim()
        if (!cleanName || !cleanRegex) { setError('请填写分类名与正则表达式'); return }
        setBusy(true); setError(''); setHint('')
        try {
          const current = parseJsonArrayText(draft.categoriesText, '分类规则')
          const res = await postJson('/categories/preview', { date: data.date, categories: [...current, { name: cleanName, regex: cleanRegex }] })
          setPreview(res)
        } catch (e) {
          setPreview(null); setError(String((e && e.message) || e))
        } finally { setBusy(false) }
      }
      function handleAddRule() {
        const cleanName = String(name || '').trim()
        const cleanRegex = String(regex || '').trim()
        if (!cleanName || !cleanRegex) { setError('请填写分类名与正则表达式'); return }
        try {
          const current = parseJsonArrayText(draft.categoriesText, '分类规则')
          if (current.some((r) => r && r.name === cleanName && r.regex === cleanRegex)) { setHint('这条规则已经在草稿里了'); return }
          applyDraft({ categoriesText: JSON.stringify([...current, { name: cleanName, regex: cleanRegex }], null, 2) })
          setHint('已加入分类规则草稿 —— 点下方「保存设置」后生效')
          setError('')
        } catch (e) { setError(String((e && e.message) || e)) }
      }
      return h('div', { className: 'dsh-h-expcard' },
        h('div', { className: 'dsh-h-expcard-label' }, '分类规则工作台 · 未分类 Top 应用（' + data.date + '）'),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } }, currentApps.map((a) => h(Button, {
          key: 'wb-' + a.app, variant: a.app === selectedApp ? 'primary' : 'quiet', onClick: () => selectApp(a.app),
          style: { padding: '2px 8px', fontSize: 11.5 },
        }, a.app + ' · ' + fmtDur(a.activeMs)))),
        h('div', { className: 'dsh-h-faint' }, '当前未分类 ' + fmtDur(uncatMs) + '（' + Math.round((uncatShare || 0) * 100) + '%）；选中应用后填写分类名并试算，结果只在当前日期回放、不会调用 AI。'),
        h(Field, {
          label: '新分类名（用 > 分层，例如 工作 > 开发）',
          control: h('input', { className: 'dsh-h-input', value: name, placeholder: '工作 > 开发', onChange: (e) => setName(e.target.value) }),
        }),
        h(Field, {
          label: '匹配正则（忽略大小写，匹配应用名或标题）',
          control: h('input', { className: 'dsh-h-input dsh-h-mono-input', value: regex, spellCheck: false, onChange: (e) => setRegex(e.target.value) }),
        }),
        preview ? h('div', { className: 'dsh-h-empty' },
          h('div', { style: { fontWeight: 600 } }, '试算结果（未保存）'),
          h('div', { className: 'dsh-h-faint' }, '未分类：' + fmtDur(preview.before.uncategorizedMs) + ' → ' + fmtDur(preview.after.uncategorizedMs)
            + (preview.diff && preview.diff.uncategorizedDeltaMs < 0 ? '（-' + fmtDur(-preview.diff.uncategorizedDeltaMs) + '）' : '')),
          ...(preview.diff && Array.isArray(preview.diff.changes) ? preview.diff.changes.slice(0, 5) : []).map((ch) => h('div', {
            key: 'wbch-' + ch.name, className: 'dsh-h-wrap', style: { fontSize: 11.5 },
          }, ch.name + '：' + fmtDur(ch.beforeMs) + ' → ' + fmtDur(ch.afterMs))),
        ) : null,
        error ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, error) : null,
        hint ? h('div', { className: 'dsh-h-faint' }, hint) : null,
        h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: 'quiet', onClick: handlePreview, disabled: busy || !selectedApp }, busy ? '试算中…' : '试算效果'),
          h(Button, { variant: 'quiet', onClick: handleAddRule, disabled: busy || !selectedApp }, '加入规则草稿'),
        ),
        h('div', { className: 'dsh-h-faint' }, '加入草稿后仍需点下方「保存设置」；保存时校验正则，无效规则会被拒绝。'),
      )
    }

    /* ---------------- self portrait (local, deterministic) ---------------- */

    function CalibrationCard(props) {
      const portrait = props.portrait
      const date = props.date
      const [goalText, setGoalText] = useState('')
      const [busy, setBusy] = useState('')
      const [error, setError] = useState('')
      const [energy, setEnergy] = useState(portrait.selfReview && portrait.selfReview.energy != null ? String(portrait.selfReview.energy) : '')
      const [satisfaction, setSatisfaction] = useState(portrait.selfReview && portrait.selfReview.satisfaction != null ? String(portrait.selfReview.satisfaction) : '')
      const [note, setNote] = useState(portrait.selfReview ? (portrait.selfReview.note || '') : '')
      useEffect(() => {
        const r = portrait.selfReview
        setEnergy(r && r.energy != null ? String(r.energy) : '')
        setSatisfaction(r && r.satisfaction != null ? String(r.satisfaction) : '')
        setNote(r ? (r.note || '') : '')
        setError('')
      }, [portrait.window, portrait.endDate, portrait.selfReview ? (portrait.selfReview.updatedAt || 0) : 0])
      const goals = Array.isArray(portrait.goals) ? portrait.goals : []
      async function runAction(label, fn) {
        if (busy) return
        setBusy(label); setError('')
        try { await fn(); props.onRefresh() } catch (e) { setError(String((e && e.message) || e)) } finally { setBusy('') }
      }
      function addGoal() {
        const text = String(goalText || '').trim()
        if (!text) return
        void runAction('goal', async () => { await postJson('/goals/add', { text }); setGoalText('') })
      }
      function toggleGoal(g) {
        void runAction(g.id, async () => { await postJson('/goals/status', { id: g.id, status: g.status === 'done' ? 'active' : 'done' }) })
      }
      function removeGoal(g) {
        void runAction(g.id, async () => { await postJson('/goals/remove', { id: g.id }) })
      }
      function saveReview() {
        void runAction('review', async () => {
          await postJson('/self-review', {
            date, energy: energy === '' ? null : Number(energy),
            satisfaction: satisfaction === '' ? null : Number(satisfaction), note,
          })
        })
      }
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-faint' }, '自我校准 · 个人目标与每周自评（本地 · 用户自述）'),
        h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, '目标与自评是主观自述，只用于和上面的客观数据对照；不会改动采集、统计或提醒。'),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 5 } }, goals.length === 0
          ? h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, '还没有目标。加一个你想在近期验证或推进的方向。')
          : goals.map((g) => h('div', { key: g.id, style: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 } },
              h('span', { style: { flex: '1 1 auto', minWidth: 0, overflowWrap: 'anywhere', fontSize: 12.5, textDecoration: g.status === 'done' ? 'line-through' : 'none', opacity: g.status === 'done' ? 0.6 : 1 } }, (g.status === 'done' ? '✓ ' : '○ ') + g.text),
              h(Button, { variant: 'quiet', onClick: () => toggleGoal(g), disabled: Boolean(busy), style: { padding: '2px 7px', fontSize: 11 } }, g.status === 'done' ? '恢复' : '完成'),
              h(Button, { variant: 'quiet', onClick: () => removeGoal(g), disabled: Boolean(busy), style: { padding: '2px 7px', fontSize: 11 } }, '删除'),
            ))),
        h('div', { className: 'dsh-h-actions' },
          h('input', { className: 'dsh-h-input', style: { flex: '1 1 160px', minWidth: 0 }, placeholder: '加一个目标（最多 10 条，200 字）', value: goalText, onChange: (e) => setGoalText(e.target.value) }),
          h(Button, { variant: 'quiet', onClick: addGoal, disabled: Boolean(busy) || !goalText.trim() }, busy === 'goal' ? '添加中…' : '添加目标'),
        ),
        h('div', { className: 'dsh-h-faint', style: { marginTop: 4 } }, '本周自评（周一为周起点，按选中日期所在周）' + (Array.isArray(portrait.selfReviews) && portrait.selfReviews.length > 1 ? ' · 区间内已保存 ' + portrait.selfReviews.length + ' 周' : '')),
        h('div', { className: 'dsh-h-actions' },
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 } }, '精力 ',
            h('select', { className: 'dsh-h-select', style: { width: 'auto', minWidth: 80 }, value: energy, 'aria-label': '精力自评', onChange: (e) => setEnergy(e.target.value) },
              h('option', { value: '' }, '未评分'), [1, 2, 3, 4, 5].map((v) => h('option', { key: 'en-' + v, value: String(v) }, v + ' / 5'))),
          ),
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 } }, '满意度 ',
            h('select', { className: 'dsh-h-select', style: { width: 'auto', minWidth: 80 }, value: satisfaction, 'aria-label': '满意度自评', onChange: (e) => setSatisfaction(e.target.value) },
              h('option', { value: '' }, '未评分'), [1, 2, 3, 4, 5].map((v) => h('option', { key: 'sa-' + v, value: String(v) }, v + ' / 5'))),
          ),
        ),
        h('textarea', { className: 'dsh-h-textarea', rows: 2, value: note, maxLength: 500, placeholder: '一句复盘：这周什么让你更有精力？什么最消耗你？（可选，最多 500 字）', 'aria-label': '本周复盘', onChange: (e) => setNote(e.target.value) }),
        h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: 'quiet', onClick: saveReview, disabled: Boolean(busy) }, busy === 'review' ? '保存中…' : '保存自评'),
          portrait.selfReview ? h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '上次更新 ' + fmtDateTime(portrait.selfReview.updatedAt)) : h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '尚未自评（可选）'),
        ),
        error ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '自评/目标保存失败：' + error) : null,
        h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '精力/满意度是 1–5 的主观自评；AI 画像叙述只会把目标和自评当作「用户自述」引用，不会当作行为事实或心理诊断。'),
      )
    }

    function PortraitSection(props) {
      const data = props.data
      const [mode, setMode] = useState('week')
      const [portrait, setPortrait] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [narrativeBusy, setNarrativeBusy] = useState(false)
      const [narrativeError, setNarrativeError] = useState('')
      const [refreshKey, setRefreshKey] = useState(0)
      useEffect(() => {
        let alive = true
        setBusy(true); setError(''); setPortrait(null)
        request('/portrait?end=' + encodeURIComponent(data.date) + '&window=' + encodeURIComponent(mode))
          .then((res) => { if (alive) setPortrait(res) })
          .catch((e) => { if (alive) { setError(String((e && e.message) || e)); setPortrait(null) } })
          .finally(() => { if (alive) setBusy(false) })
        return () => { alive = false }
      }, [data.date, mode, refreshKey])
      async function handleNarrative() {
        if (narrativeBusy) return
        setNarrativeBusy(true); setNarrativeError('')
        try {
          await postJson('/portrait/narrative', { end: data.date, window: mode })
          setRefreshKey((k) => k + 1)
        } catch (e) {
          setNarrativeError(String((e && e.message) || e))
        } finally {
          setNarrativeBusy(false)
        }
      }
      function portraitRows(items, kind) {
        const rows = Array.isArray(items) ? items : []
        if (rows.length === 0) return h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, '暂无明细')
        return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 5 } }, rows.map((it, i) => {
          const name = kind === 'category' ? it.name + (it.private ? ' · 私有（不进 AI）' : '')
            : kind === 'project' ? it.name + (it.unassigned ? '（可配置规则）' : '') : it.app
          const pct = Math.max(0, Math.min(100, Math.round((Number(it.share) || 0) * 100)))
          return h('div', { key: 'pt-' + kind + '-' + i, className: 'dsh-h-portrait-row' },
            h('div', { className: 'dsh-h-portrait-head' },
              h('span', { className: 'dsh-h-portrait-name', title: name }, name),
              h('span', { className: 'dsh-h-portrait-val' }, pct + '% · ' + fmtDur(it.activeMs)),
            ),
            h('div', { className: 'dsh-h-portrait-bar' }, h('div', { className: 'dsh-h-portrait-bar-fill', style: { width: Math.max(2, pct) + '%' } })),
          )
        }))
      }
      return h(Section, { title: '自我画像', meta: '本机 · 只读每日快照 · 不调用 AI' },
        h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: mode === 'week' ? 'primary' : 'quiet', onClick: () => setMode('week'), style: { padding: '2px 8px', fontSize: 11.5 } }, '近 7 天'),
          h(Button, { variant: mode === 'month' ? 'primary' : 'quiet', onClick: () => setMode('month'), style: { padding: '2px 8px', fontSize: 11.5 } }, '近 4 周'),
          h('span', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, '行为观察，不是效率或人格评分'),
        ),
        busy && !portrait ? h('div', { className: 'dsh-h-faint' }, '正在汇总画像…') : null,
        error ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '画像加载失败：' + error) : null,
        portrait ? h('div', { className: 'dsh-h-portrait', 'data-window': portrait.window },
          h('div', { className: 'dsh-h-empty' },
            h('div', { style: { fontWeight: 600 } }, portrait.windowLabel + ' · ' + portrait.startDate + ' → ' + portrait.endDate),
            h('div', { className: 'dsh-h-faint' }, '覆盖 ' + portrait.coverage.daysWithData + '/' + portrait.coverage.windowDays + ' 天有记录'
              + (portrait.coverage.daysWithData > 0 && portrait.coverage.partial ? '（覆盖不足，以下只代表有记录的天）' : '')),
            portrait.coverage.daysWithData > 0 ? h('div', { className: 'dsh-h-trend-summary' },
              h('span', { className: 'dsh-h-trend-total' }, '日均活跃 ' + fmtDur(portrait.totals.avgActiveMs)),
              h('span', { className: 'dsh-h-faint' }, '日均切换 ' + portrait.totals.avgSwitches + ' 次'),
              h('span', { className: 'dsh-h-faint' }, '专注块中位 ' + fmtDur(portrait.focus.medianDailyFocusMs)),
              h('span', { className: 'dsh-h-faint' }, '单日最长 ' + fmtDur(portrait.focus.longestFocusMs)),
              h('span', { className: 'dsh-h-faint' }, '每小时切换 ' + portrait.focus.switchesPerHour + ' 次'),
            ) : null,
            portrait.observations && portrait.observations.length ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 } },
              portrait.observations.map((s, i) => h('div', { key: 'pobs-' + i, className: 'dsh-h-wrap', style: { fontSize: 12.5, lineHeight: 1.55 } }, '· ' + s)),
            ) : null,
          ),
          (portrait.coverage.daysWithData > 0 && portrait.rhythm.hourlyDays > 0 && portrait.rhythm.hourlyActiveMs.some((n) => n > 0)) ? h('div', { className: 'dsh-h-empty', style: { gap: 2 } },
            h('div', { className: 'dsh-h-faint' }, '24 小时节律 · 活跃时长分布' + (portrait.rhythm.peakHours.length ? ' · 峰值时段 ' + portrait.rhythm.peakHours.map((p) => p.label).join('、') : '')),
            h('div', { className: 'dsh-h-rhythm' }, portrait.rhythm.hourlyActiveMs.map((ms, hour) => {
              const max = Math.max(1, ...portrait.rhythm.hourlyActiveMs)
              const isNight = hour >= 22 || hour < 6
              return h('div', { key: 'rh-' + hour, className: 'dsh-h-rhythm-col', title: String(hour).padStart(2, '0') + ':00 时段 · ' + fmtDur(ms) },
                h('div', { className: 'dsh-h-rhythm-track' },
                  h('div', { className: 'dsh-h-rhythm-fill' + (isNight ? ' is-night' : ''), style: { height: ms > 0 ? Math.max(4, Math.round(ms / max * 100)) + '%' : '0%' } }),
                ),
                h('div', { className: 'dsh-h-rhythm-tick' }, hour % 6 === 0 ? String(hour).padStart(2, '0') : ''),
              )
            })),
            h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '夜间（22:00–06:00）占全部活跃 ' + Math.round(portrait.rhythm.nightShare * 100) + '% · 深夜活跃日（夜间≥30 分钟）' + portrait.rhythm.lateNightDays + ' 天'
              + (portrait.rhythm.firstActiveHour !== null ? ' · 活跃跨度 ' + String(portrait.rhythm.firstActiveHour).padStart(2, '0') + ':00–' + String(portrait.rhythm.lastActiveHour).padStart(2, '0') + ':59' : '')),
          ) : null,
          portrait.coverage.daysWithData > 0 ? h('div', { className: 'dsh-h-empty' },
            h('div', { className: 'dsh-h-portrait-grid' },
              h('div', null, h('div', { className: 'dsh-h-faint', style: { marginBottom: 4 } }, '分类结构'), portraitRows(portrait.categories, 'category')),
              h('div', null, h('div', { className: 'dsh-h-faint', style: { marginBottom: 4 } }, '应用结构'), portraitRows(portrait.apps, 'app')),
              h('div', null, h('div', { className: 'dsh-h-faint', style: { marginBottom: 4 } }, '项目结构'), portraitRows(portrait.projects, 'project')),
            ),
          ) : null,
          (portrait.experiments && portrait.experiments.items && portrait.experiments.items.length > 0) ? h('div', { className: 'dsh-h-empty' },
            h('div', { className: 'dsh-h-faint' }, '小实验反馈 · 试了 ' + portrait.experiments.tried + ' 次 / 没试 ' + portrait.experiments.skipped + ' 次'),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 3 } }, portrait.experiments.items.slice(0, 5).map((it, i) => h('div', { key: 'pexp-' + i, className: 'dsh-h-wrap', style: { fontSize: 12 } },
              '· ' + it.date.slice(5) + ' · ' + (it.result === 'tried' ? '试了' : '没试') + '：' + it.text))),
          ) : null,
          h(CalibrationCard, { date: data.date, portrait, onRefresh: () => setRefreshKey((k) => k + 1) }),
          h('div', { className: 'dsh-h-empty' },
            h('div', { className: 'dsh-h-faint' }, 'AI 画像叙述（可选 · 默认不调用）'),
            portrait.narrative && portrait.narrative.text ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '生成于 ' + fmtDateTime(portrait.narrative.generatedAt) + (portrait.narrative.model ? ' · ' + portrait.narrative.model : '') + ' · AI 只看到经过隐私过滤的汇总'),
              h('div', { className: 'dsh-h-wrap', style: { whiteSpace: 'pre-wrap', fontSize: 12.5, lineHeight: 1.6 } }, portrait.narrative.text),
            ) : h('div', { className: 'dsh-h-faint', style: { fontSize: 11.5 } }, '尚未生成。AI 只会看到经过隐私过滤的 AI 可见汇总（无标题、无私有分类样本时间），不会看到原始记录；没有可用模型时生成会报错，不会静默失败。'),
            narrativeError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, 'AI 叙述失败：' + narrativeError) : null,
            h('div', { className: 'dsh-h-actions' },
              h(Button, { variant: 'quiet', onClick: handleNarrative, disabled: narrativeBusy || portrait.coverage.daysWithData === 0 }, narrativeBusy ? '生成中…' : (portrait.narrative && portrait.narrative.text ? '重新生成 AI 画像叙述' : '生成 AI 画像叙述')),
            ),
          ),
          h('div', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '画像只在本机由每日快照汇总（近 4 周需要快照积累；覆盖不足时只呈现有记录的天）；不含标题、不调用 AI、不做人格/效率评分；AI 可见画像会另用经过隐私过滤的汇总。'),
        ) : null,
      )
    }

    /* ---------------- settings ---------------- */

    function SettingsSection(props) {
      const draft = props.draft
      const data = props.data
      const diag = props.diag || {}
      const applyDraft = props.applyDraft
      const rs = data.reminderState || {}
      const mutedUntil = draft ? (Number(draft.reminderMutedUntil) || 0) : 0
      const mutedNow = mutedUntil > Date.now()
      const lastKindLabels = { work: '连续使用提醒', night: '夜间收工提醒', test: '测试提醒', report: '日报完成通知' }
      const lastKindLabel = lastKindLabels[rs.lastKind] || (rs.lastKind ? String(rs.lastKind) : '提醒')
      const lastStateText = rs.lastAttemptAt
        ? '最近一次提醒：' + lastKindLabel + ' · ' + fmtDateTime(rs.lastAttemptAt) + (rs.lastError ? '（发送失败：' + rs.lastError + '）' : '')
        : '还没有发送过提醒'
      const collectorAlive = Boolean(data.collector && data.collector.alive) && data.settings.enabled !== false
      const pauseUntilValue = draft ? (Number(draft.pauseUntil) || 0) : 0
      const pauseNow = pauseUntilValue > (Number(data.now) || Date.now())
      const storage = data.storage || {}
      const [confirmClear, setConfirmClear] = useState('')
      return h('details', { className: 'dsh-h-details' },
        h('summary', null, '采集与隐私设置'),
        draft ? h('div', { className: 'dsh-h-settings' },
          h('div', { className: 'dsh-h-group' },
            h('div', { className: 'dsh-h-group-title' }, '采集与通知'),
            h(SwitchRow, {
              title: '开启采集',
              desc: '关闭会停止后台采集器并移除开机自启；已记录的原始数据保留。',
              checked: draft.enabled,
              onChange: (v) => applyDraft({ enabled: v }),
            }),
            h(SwitchRow, {
              title: '开机自启采集器',
              desc: 'Windows 登录后自动在后台采集（当前用户级，不请求管理员权限）。',
              checked: draft.autoStart,
              disabled: !draft.enabled,
              onChange: (v) => applyDraft({ autoStart: v }),
            }),
            h(SwitchRow, {
              title: '每天自动生成日报',
              desc: 'DSH 当时没开，会在下次启动补跑前一天。',
              checked: draft.autoAnalyze,
              onChange: (v) => applyDraft({ autoAnalyze: v }),
            }),
            h(Field, {
              label: '自动分析时间',
              control: h('input', {
                type: 'time',
                className: 'dsh-h-input',
                style: { width: 96 },
                value: draft.analysisTime,
                disabled: !draft.autoAnalyze,
                'aria-label': '自动分析时间',
                onChange: (e) => applyDraft({ analysisTime: e.target.value || '22:00' }),
              }),
            }),
            h('div', { className: 'dsh-h-actions' },
              pauseNow
                ? h(Button, { variant: 'quiet', onClick: () => props.onPauseCollection(0), disabled: props.saving }, '恢复采集')
                : h(Button, { variant: 'quiet', onClick: () => props.onPauseCollection(30), disabled: props.saving }, '暂停采集 30 分钟'),
              !pauseNow ? h(Button, { variant: 'quiet', onClick: () => props.onPauseCollection(60), disabled: props.saving }, '暂停采集 1 小时') : null,
              h('span', { className: 'dsh-h-faint' }, pauseNow ? '已暂停至 ' + fmtDateTime(pauseUntilValue) : '临时暂停不停止采集器，只暂停写原始记录与自动提醒'),
            ),
          ),

          h('div', { className: 'dsh-h-group' },
            h('div', { className: 'dsh-h-group-title' }, 'AI 与隐私'),
            h(SwitchRow, {
              title: '本地日报也做脱敏',
              desc: '日报 Markdown 也去掉 URL 参数、邮箱和长 Token。',
              checked: draft.redactLocalReports,
              onChange: (v) => applyDraft({ redactLocalReports: v }),
            }),
            h(Field, {
              label: '发给 AI 的标题档位',
              control: h('select', {
                className: 'dsh-h-select',
                value: draft.aiTitleMode,
                'aria-label': '发给 AI 的标题档位',
                onChange: (e) => applyDraft({ aiTitleMode: e.target.value }),
              },
                h('option', { value: 'redacted' }, '脱敏标题（默认：去 URL 参数、邮箱、长 Token）'),
                h('option', { value: 'none' }, '仅统计：不发送任何窗口标题'),
              ),
            }),
            h(SwitchRow, {
              title: '未分类的活动也不进 AI',
              desc: '勾选后，未命中任何分类规则的样本在送入 AI 前被剔除；本地面板仍可见。',
              checked: draft.aiExcludeUncategorized,
              onChange: (v) => applyDraft({ aiExcludeUncategorized: v }),
            }),
            h(SwitchRow, {
              title: '允许 DSH 助手读取习惯数据',
              desc: '只读工具 habit_read：day 返回与 AI 日报同源且已按上方隐私设置过滤的上下文，week 仅返回数值摘要；默认关闭，不修改任何数据。',
              checked: draft.agentToolsEnabled,
              onChange: (v) => applyDraft({ agentToolsEnabled: v }),
            }),
          ),

          h('div', { className: 'dsh-h-group' },
            h('div', { className: 'dsh-h-group-title' }, '提醒与休息'),
            h(SwitchRow, {
              title: '夜间收工提醒',
              desc: '设定时间后仍在活跃时提醒一次收工；每晚最多一次，窗口默认到次日 04:00。',
              checked: draft.nightReminderEnabled,
              onChange: (v) => applyDraft({ nightReminderEnabled: v }),
            }),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(Field, {
                label: '开始时间',
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.nightReminderTime, disabled: !draft.nightReminderEnabled,
                  onChange: (e) => applyDraft({ nightReminderTime: e.target.value || '23:00' }),
                }),
              }),
              h(Field, {
                label: '结束时间（次日）',
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.nightReminderEnd, disabled: !draft.nightReminderEnabled,
                  onChange: (e) => applyDraft({ nightReminderEnd: e.target.value || '04:00' }),
                }),
              }),
            ),
            h(SwitchRow, {
              title: '连续使用提醒',
              desc: '连续活跃达到设定分钟数时提醒起来活动；空闲或锁屏会重置计时，提醒后重新计数。',
              checked: draft.workBreakReminderEnabled,
              onChange: (v) => applyDraft({ workBreakReminderEnabled: v }),
            }),
            h(Field, {
              label: '提醒间隔（分钟，20–180）',
              control: h('input', {
                type: 'number', min: 20, max: 180, step: 5, className: 'dsh-h-input', style: { width: 96 },
                value: draft.workBreakMinutes, disabled: !draft.workBreakReminderEnabled,
                onChange: (e) => applyDraft({ workBreakMinutes: e.target.value === '' ? '' : Number(e.target.value) }),
              }),
              hint: '默认 50 分钟；空闲判定沿用采集器的空闲阈值（默认 5 分钟）。',
            }),
            h(SwitchRow, {
              title: '报告生成后提醒',
              desc: '每天自动生成的日报完成后发一条 Windows 通知；手动分析不通知。',
              checked: draft.reportNotifyEnabled,
              onChange: (v) => applyDraft({ reportNotifyEnabled: v }),
            }),
            h(SwitchRow, {
              title: '提醒静音时段',
              desc: '时段内不弹夜间/连续使用提醒；测试提醒与日报通知不受影响。',
              checked: draft.reminderQuietHoursEnabled,
              onChange: (v) => applyDraft({ reminderQuietHoursEnabled: v }),
            }),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(Field, {
                label: '静音开始',
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.reminderQuietStart, disabled: !draft.reminderQuietHoursEnabled,
                  onChange: (e) => applyDraft({ reminderQuietStart: e.target.value || '00:30' }),
                }),
              }),
              h(Field, {
                label: '静音结束',
                control: h('input', {
                  type: 'time', className: 'dsh-h-input', style: { width: 96 },
                  value: draft.reminderQuietEnd, disabled: !draft.reminderQuietHoursEnabled,
                  onChange: (e) => applyDraft({ reminderQuietEnd: e.target.value || '07:00' }),
                }),
              }),
            ),
            h(Field, {
              label: '提醒静音应用（每行一个进程名，忽略大小写与 .exe；会议/演示时命中不弹提醒）',
              control: h('textarea', {
                rows: 4, className: 'dsh-h-textarea', value: draft.reminderMuteAppsText, spellCheck: false,
                onChange: (e) => applyDraft({ reminderMuteAppsText: e.target.value }),
              }),
            }),
            h('div', { className: 'dsh-h-actions' },
              h(Button, {
                variant: 'quiet', onClick: props.onTestReminder,
                disabled: Boolean(props.reminderTesting) || !collectorAlive,
                title: collectorAlive ? '' : '采集器未运行或已暂停，无法发送测试提醒',
              }, props.reminderTesting ? '发送中…' : '发送测试提醒'),
              mutedNow
                ? h(Button, { variant: 'quiet', onClick: () => props.onMuteReminders('off'), disabled: props.saving }, '取消静音')
                : h(Button, { variant: 'quiet', onClick: () => props.onMuteReminders('hour'), disabled: props.saving }, '静音 1 小时'),
              !mutedNow ? h(Button, { variant: 'quiet', onClick: () => props.onMuteReminders('night'), disabled: props.saving }, '静音到明早 7 点') : null,
              h('span', { className: 'dsh-h-faint' }, mutedNow ? '已静音至 ' + fmtDateTime(mutedUntil) : '未静音'),
            ),
            h('div', { className: 'dsh-h-faint' }, lastStateText),
            h('div', { className: 'dsh-h-faint' }, '提醒走 Windows 系统通知（托盘气泡），可能被专注助手 / 勿扰模式拦截；默认全部关闭。'),
          ),

          h('div', { className: 'dsh-h-group' },
            h('div', { className: 'dsh-h-group-title' }, '规则'),
            h(Field, {
              label: '分类规则（JSON 数组；name 用 > 分层，regex 忽略大小写匹配应用名或标题，priority 可省略，private: true 不进 AI）',
              control: h('textarea', {
                rows: 10,
                className: 'dsh-h-textarea dsh-h-mono-input',
                value: draft.categoriesText,
                spellCheck: false,
                onChange: (e) => applyDraft({ categoriesText: e.target.value }),
              }),
              extra: h('div', { className: 'dsh-h-actions dsh-h-actions--tight' },
                h(Button, {
                  variant: 'quiet',
                  onClick: () => applyDraft({ categoriesText: JSON.stringify(Array.isArray(data.defaultCategories) ? data.defaultCategories : [], null, 2) }),
                }, '恢复内置默认分类'),
                h('span', { className: 'dsh-h-faint' }, '保存时校验正则；无效规则会被拒绝'),
              ),
            }),
            h(CategoryWorkbench, { data, draft, applyDraft }),
            h(Field, {
              label: '项目规则（JSON 数组）：{ name, regex, priority? }；匹配应用名或标题后归入该项目，未命中为「未归属项目」',
              control: h('textarea', {
                rows: 3,
                className: 'dsh-h-textarea dsh-h-mono-input',
                value: draft.projectRulesText,
                spellCheck: false,
                placeholder: '[{"name":"项目 Alpha","regex":"Alpha|alpha-project"}]',
                onChange: (e) => applyDraft({ projectRulesText: e.target.value }),
              }),
              hint: '正则忽略大小写，分别匹配应用名与归一化后的窗口标题；多条命中按 priority（未写=0，后写优先）选择。归属在排除/隐私/别名之后计算，影响面板项目结构、每日快照/近 7 天趋势、行为画像、活动搜索与 AI 可见汇总（含「未归属项目」）；不改写 raw。无匹配时所有时间记在「未归属项目」。',
            }),
            h(Field, {
              label: '应用别名（每行一条：原进程名 => 显示名；忽略大小写与 .exe；用于合并多个入口）',
              control: h('textarea', {
                rows: 3,
                className: 'dsh-h-textarea',
                value: draft.appAliasesText,
                spellCheck: false,
                placeholder: 'claude => Claude Code',
                onChange: (e) => applyDraft({ appAliasesText: e.target.value }),
              }),
              hint: '在排除/隐私规则之后应用：合并应用排行、片段、分类匹配、周报与 AI 可见应用统计；不改写 raw。示例：Claude CLI => Claude Code',
            }),
            h(Field, {
              label: '排除的应用（每行一个进程名，忽略大小写与 .exe；命中不写入）',
              control: h('textarea', {
                rows: 4,
                className: 'dsh-h-textarea',
                value: draft.excludeAppsText,
                spellCheck: false,
                onChange: (e) => applyDraft({ excludeAppsText: e.target.value }),
              }),
            }),
            h(Field, {
              label: '排除的窗口标题关键词（每行一个，子串匹配；命中不写入）',
              control: h('textarea', {
                rows: 3,
                className: 'dsh-h-textarea',
                value: draft.excludeTitleKeywordsText,
                spellCheck: false,
                onChange: (e) => applyDraft({ excludeTitleKeywordsText: e.target.value }),
              }),
            }),
            h(Field, {
              label: '隐私规则（JSON 数组）：{ pattern, field: "app" | "title", action: "drop" | "redact", replacement? }',
              control: h('textarea', {
                rows: 4,
                className: 'dsh-h-textarea dsh-h-mono-input',
                value: draft.privacyRulesText,
                spellCheck: false,
                onChange: (e) => applyDraft({ privacyRulesText: e.target.value }),
              }),
              hint: 'drop = 整条不记录；redact = 把命中的字段替换为 replacement（默认「已隐藏」）并保留应用/时长。示例：[{"pattern":"银行|网银","field":"title","action":"redact","replacement":"[已隐藏]"}]。新规则对采集即时生效，也会在读聚合时重新过滤旧原始数据；磁盘上的旧 JSONL 文件要等保留期轮转或手动清理才会消失。',
            }),
          ),

          h('div', { className: 'dsh-h-group' },
            h('div', { className: 'dsh-h-group-title' }, '数据管理'),
            h('div', { className: 'dsh-h-faint' }, '原始记录 ' + (storage.rawFiles || 0) + ' 个文件 · ' + fmtBytes(storage.rawBytes) + '；日报 ' + (storage.reportFiles || 0) + ' 个 · ' + fmtBytes(storage.reportBytes) + '；每日快照 ' + (storage.snapshotDays || 0) + ' 天'),
            h('div', { className: 'dsh-h-actions' },
              h(Button, { variant: 'quiet', onClick: () => props.onExport('settings'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'settings' ? '导出中…' : '导出设置 JSON'),
              h(Button, { variant: 'quiet', onClick: () => props.onExport('reports'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'reports' ? '导出中…' : '导出全部日报 JSON'),
            ),
            h('div', { className: 'dsh-h-actions' },
              h(Button, { variant: 'quiet', onClick: () => props.onExport('research'), disabled: Boolean(props.exportBusy) }, props.exportBusy === 'research' ? '导出中…' : '导出研究数据 JSON（匿名）'),
              h('span', { className: 'dsh-h-faint', style: { fontSize: 11 } }, '每日 AI 可见汇总 + 处理后采样：应用/项目伪名、时间偏移秒、无标题；私有分类/未分类按 AI 口径排除；不含日报、实验、目标、自评等自由文本。'),
            ),
            h('div', { className: 'dsh-h-actions' },
              confirmClear === 'today'
                ? h(Button, { variant: 'primary', onClick: () => { props.onClearRaw('today'); setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, props.clearBusy === 'today' ? '清理中…' : '再点一次确认删除今日原始记录')
                : h(Button, { variant: 'quiet', onClick: () => setConfirmClear('today'), disabled: Boolean(props.clearBusy) }, '删除今日原始记录'),
              confirmClear === 'all'
                ? h(Button, { variant: 'primary', onClick: () => { props.onClearRaw('all'); setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, props.clearBusy === 'all' ? '清理中…' : '再点一次确认删除全部原始记录')
                : h(Button, { variant: 'quiet', onClick: () => setConfirmClear('all'), disabled: Boolean(props.clearBusy) }, '删除全部原始记录'),
              confirmClear ? h(Button, { variant: 'quiet', onClick: () => setConfirmClear(''), disabled: Boolean(props.clearBusy) }, '取消') : null,
            ),
            h('div', { className: 'dsh-h-faint' }, '删除只针对 raw/YYYY-MM-DD.jsonl 原始采样；日报、每日快照、设置与提醒状态都不会被删除。删除不可撤销，需要点两次确认。'),
          ),

          (diag.initError || diag.tickError || diag.syncError)
            ? h('div', { className: 'dsh-h-diag' }, [diag.initError ? '初始化：' + diag.initError : '', diag.tickError ? '调度：' + diag.tickError : '', diag.syncError ? '采集器：' + diag.syncError : ''].filter(Boolean).join('；'))
            : null,
          (diag.routeOk === false && diag.routeReason && diag.routeReason !== 'not-run')
            ? h('div', { className: 'dsh-h-diag' }, '面板接口状态：' + diag.routeReason)
            : null,

          h('div', { className: 'dsh-h-actions', style: { paddingTop: 12 } },
            h(Button, { variant: 'primary', onClick: props.onSave, disabled: props.saving || !props.settingsDirty }, props.saving ? '保存中…' : '保存设置'),
            h(Button, {
              onClick: () => { props.onRevert(props.settings); props.onClearMessages() },
              disabled: props.saving || !props.settingsDirty,
            }, '撤销修改'),
            props.settingsDirty ? h('span', { className: 'dsh-h-faint' }, '有未保存的修改') : null,
          ),

          h('div', { className: 'dsh-h-foot', style: { paddingTop: 12 } },
            '所有原始记录只保存在这台电脑。不截屏、不记录按键、不读取剪贴板；生成日报时按上方「发给 AI 的标题档位」把聚合统计（以及脱敏标题或仅统计）交给 DSH 的模型服务；私有分类与勾选排除的未分类活动在送入 AI 前整体剔除。',
            data.dataDir ? h('div', { className: 'dsh-h-foot-path', style: { marginTop: 3 } }, '数据目录：' + data.dataDir) : null,
          ),
        ) : h('div', { className: 'dsh-h-faint' }, '读取中…'),
      )
    }

    /* ---------------- panel ---------------- */

    function Panel() {
      const [selectedDate, setSelectedDate] = useState(null)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [actionError, setActionError] = useState('')
      const [notice, setNotice] = useState('')
      const [analyzing, setAnalyzing] = useState(false)
      const [saving, setSaving] = useState(false)
      const [draft, setDraft] = useState(null)
      const [copied, setCopied] = useState(false)
      const [detailsOpen, setDetailsOpen] = useState(false)
      const [preview, setPreview] = useState(null)
      const [previewLoading, setPreviewLoading] = useState(false)
      const [previewError, setPreviewError] = useState('')
      const [reminderTesting, setReminderTesting] = useState(false)
      const [experimentBusy, setExperimentBusy] = useState(false)
      const [exportBusy, setExportBusy] = useState('')
      const [clearBusy, setClearBusy] = useState('')
      const [searchQuery, setSearchQuery] = useState('')
      const [searchResults, setSearchResults] = useState(null)
      const [searchError, setSearchError] = useState('')
      const [searchBusy, setSearchBusy] = useState(false)
      const dateRef = useRef(null)
      const loadedOnceRef = useRef(false)
      dateRef.current = selectedDate

      const load = useCallback(async (date, keepDate) => {
        try {
          const res = await getOverview(date || undefined)
          setData(res)
          setLoadError('')
          if (!keepDate) setSelectedDate(res.date)
          loadedOnceRef.current = true
        } catch (e) {
          setLoadError(String((e && e.message) || e))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => { void load(null) }, [load])
      useEffect(() => {
        if (!selectedDate) return
        if (data && data.date === selectedDate && loadedOnceRef.current) {
          // initial load already returned this date; avoid a duplicate immediate request
          loadedOnceRef.current = false
          return
        }
        void load(selectedDate, true)
      }, [selectedDate, load])
      useEffect(() => {
        if (data && draft === null) setDraft(pickDraft(data.settings))
      }, [data, draft])
      useEffect(() => {
        const t = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          if (!analyzing && !saving) void load(dateRef.current || undefined, true)
        }, 15000)
        return () => clearInterval(t)
      }, [load, analyzing, saving])
      const activeDateKey = data ? data.date : ''
      useEffect(() => {
        setPreview(null)
        setPreviewError('')
        setSearchQuery('')
        setSearchResults(null)
        setSearchError('')
      }, [activeDateKey])

      const flash = useCallback((msg) => {
        setNotice(msg)
        setActionError('')
      }, [])

      async function handleAnalyze() {
        if (!data || analyzing) return
        setAnalyzing(true); setActionError(''); setNotice('')
        try {
          await postJson('/analyze', { date: data.date, force: true })
          flash('日报已生成')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          await load(data.date, true)
        } finally {
          setAnalyzing(false)
        }
      }

      async function handleSaveSettings() {
        if (!draft || saving) return
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', {
            enabled: Boolean(draft.enabled),
            autoStart: Boolean(draft.autoStart),
            autoAnalyze: Boolean(draft.autoAnalyze),
            analysisTime: draft.analysisTime,
            redactLocalReports: Boolean(draft.redactLocalReports),
            excludeApps: splitLines(draft.excludeAppsText),
            excludeTitleKeywords: splitLines(draft.excludeTitleKeywordsText),
            categories: parseJsonArrayText(draft.categoriesText, '分类规则'),
            privacyRules: parseJsonArrayText(draft.privacyRulesText, '隐私规则'),
            aiTitleMode: draft.aiTitleMode,
            aiExcludeUncategorized: Boolean(draft.aiExcludeUncategorized),
            nightReminderEnabled: Boolean(draft.nightReminderEnabled),
            nightReminderTime: draft.nightReminderTime,
            nightReminderEnd: draft.nightReminderEnd,
            workBreakReminderEnabled: Boolean(draft.workBreakReminderEnabled),
            workBreakMinutes: Number(draft.workBreakMinutes),
            reminderQuietHoursEnabled: Boolean(draft.reminderQuietHoursEnabled),
            reminderQuietStart: draft.reminderQuietStart,
            reminderQuietEnd: draft.reminderQuietEnd,
            reminderMuteApps: splitLines(draft.reminderMuteAppsText),
            reminderMutedUntil: Number(draft.reminderMutedUntil) || 0,
            reportNotifyEnabled: Boolean(draft.reportNotifyEnabled),
            pauseUntil: Number(draft.pauseUntil) || 0,
            appAliases: parseAppAliasesText(draft.appAliasesText),
            projectRules: parseJsonArrayText(draft.projectRulesText, '项目规则'),
            agentToolsEnabled: Boolean(draft.agentToolsEnabled),
          })
          setDraft(pickDraft(res.settings))
          setPreview(null)
          flash(res.settings.enabled ? '设置已保存，采集已开启' : '设置已保存，采集已暂停')
          await load(data ? data.date : undefined, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          try { await load(data ? data.date : undefined, true) } catch (ignore) { /* ignore */ }
        } finally {
          setSaving(false)
        }
      }

      async function handleTestReminder() {
        if (!data || reminderTesting) return
        setReminderTesting(true); setActionError(''); setNotice('')
        try {
          await postJson('/reminders/test', {})
          flash('测试提醒已排队，最多约 5 秒后出现；若没看到，请检查 Windows 通知 / 专注助手设置')
          setTimeout(() => { void load(dateRef.current || undefined, true) }, 7000)
        } catch (e) {
          setActionError(String((e && e.message) || e))
        } finally {
          setReminderTesting(false)
        }
      }

      async function handleAdoptExperiment(text) {
        if (!data || experimentBusy) return
        setExperimentBusy(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/experiments/adopt', { text, sourceDate: data.date })
          flash(res.duplicate ? '这个小实验已经采纳过了' : '已设为小实验，次日会提醒你反馈')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
        } finally {
          setExperimentBusy(false)
        }
      }

      async function handleResolveExperiment(id, result) {
        if (!data || experimentBusy) return
        setExperimentBusy(true); setActionError(''); setNotice('')
        try {
          await postJson('/experiments/resolve', { id, result })
          flash(result === 'tried' ? '已记录：试了' : result === 'skipped' ? '已记录：没试' : '已改到明天')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
        } finally {
          setExperimentBusy(false)
        }
      }

      async function handlePauseCollection(minutes) {
        if (!data || saving) return
        const until = minutes > 0 ? Date.now() + Number(minutes) * 60000 : 0
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', { pauseUntil: until })
          setDraft((prev) => prev ? Object.assign({}, prev, { pauseUntil: res.settings.pauseUntil }) : pickDraft(res.settings))
          flash(until > 0 ? '采集已临时暂停至 ' + fmtDateTime(until) + '，到时自动恢复' : '已恢复采集')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          try { await load(data.date, true) } catch (ignore) { /* ignore */ }
        } finally {
          setSaving(false)
        }
      }

      async function handleExport(kind) {
        if (!data || exportBusy) return
        setExportBusy(kind); setActionError(''); setNotice('')
        try {
          const res = await request('/data/export?kind=' + encodeURIComponent(kind))
          const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' })
          if (!URL.createObjectURL) throw new Error('当前环境不支持下载')
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = 'dsh-habit-' + (kind === 'reports' ? 'reports' : kind === 'research' ? 'research-export' : 'settings') + '-' + (data.today || data.date || '') + '.json'
          document.body.appendChild(a)
          a.click()
          a.remove()
          setTimeout(() => { try { URL.revokeObjectURL(url) } catch (ignore) { /* ignore */ } }, 1000)
          flash(kind === 'reports' ? '已开始下载全部日报 JSON（共 ' + (res.count || 0) + ' 份）' : kind === 'research' ? '已开始下载匿名研究数据 JSON（含处理后采样）' : '已开始下载设置 JSON')
        } catch (e) {
          setActionError('导出失败：' + String((e && e.message) || e))
        } finally {
          setExportBusy('')
        }
      }

      async function handleClearRaw(scope) {
        if (!data || clearBusy) return
        setClearBusy(scope); setActionError(''); setNotice('')
        try {
          const res = await postJson('/data/clear-raw', { scope })
          flash(res.count > 0 ? '已删除 ' + res.count + ' 个原始记录文件（日报 / 快照 / 设置保留）' : '没有可删除的原始记录')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
        } finally {
          setClearBusy('')
        }
      }

      async function handleMuteReminders(kind) {
        if (!data || saving) return
        let until = 0
        if (kind === 'hour') until = Date.now() + 3600000
        else if (kind === 'night') {
          const t = new Date()
          t.setHours(7, 0, 0, 0)
          if (t.getTime() <= Date.now()) t.setDate(t.getDate() + 1)
          until = t.getTime()
        }
        setSaving(true); setActionError(''); setNotice('')
        try {
          const res = await postJson('/settings', { reminderMutedUntil: until })
          setDraft((prev) => prev ? Object.assign({}, prev, { reminderMutedUntil: res.settings.reminderMutedUntil }) : pickDraft(res.settings))
          flash(until > 0 ? '提醒已静音至 ' + fmtDateTime(until) + '，可随时取消' : '已取消提醒静音')
          await load(data.date, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          try { await load(data.date, true) } catch (ignore) { /* ignore */ }
        } finally {
          setSaving(false)
        }
      }

      async function handleSearch(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (!data || searchBusy) return
        const q = String(searchQuery || '').trim()
        if (!q) { setSearchResults(null); setSearchError(''); return }
        setSearchBusy(true); setSearchError('')
        try {
          const res = await request('/search?date=' + encodeURIComponent(data.date) + '&q=' + encodeURIComponent(q))
          setSearchResults(res)
        } catch (e) {
          setSearchResults(null); setSearchError(String((e && e.message) || e))
        } finally {
          setSearchBusy(false)
        }
      }

      async function loadPreview() {
        if (!data || previewLoading) return
        setPreviewLoading(true); setPreviewError('')
        try {
          const res = await request('/preview?date=' + encodeURIComponent(data.date))
          setPreview(res)
        } catch (e) {
          setPreview(null)
          setPreviewError(String((e && e.message) || e))
        } finally {
          setPreviewLoading(false)
        }
      }

      async function handleCopy() {
        try {
          const md = data && data.report && data.report.markdown
          if (!md) return
          if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(md)
          else throw new Error('clipboard unavailable')
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        } catch (e) {
          setActionError('复制失败：' + String((e && e.message) || e))
        }
      }

      const styleTag = h('style', { dangerouslySetInnerHTML: { __html: CSS } })

      if (!data) {
        return h('div', { className: ROOT_CLASS },
          styleTag,
          h('div', { className: 'dsh-h-header' },
            h('div', { className: 'dsh-h-brand' },
              h('span', { className: 'dsh-h-mark' }, h(HabitIcon, { size: 17 })),
              h('h2', { className: 'dsh-h-title' }, '电脑习惯'),
            ),
          ),
          loadError
            ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { marginTop: 12 } }, loadError)
            : h('div', { className: 'dsh-h-faint', style: { marginTop: 12 } }, loading ? '读取中…' : '暂无数据'),
          loadError ? h('div', { className: 'dsh-h-actions', style: { marginTop: 10 } }, h(Button, { onClick: () => { setLoading(true); void load(null) } }, '重试')) : null,
        )
      }

      const agg = data.aggregation || {}
      const settings = data.settings || {}
      const reportData = data.report
      const analysis = data.analysis || {}
      const status = collectorStatus(data)
      const dates = Array.isArray(data.dates) && data.dates.length ? data.dates : [data.today]
      const liveError = analysis.status === 'error' && analysis.error ? analysis.error : ''
      const hasEnough = Number(agg.activeMs) >= 60000
      const applyDraft = (patch) => setDraft(Object.assign({}, draft, patch))
      const settingsDirty = draft && JSON.stringify(draft) !== JSON.stringify(pickDraft(settings))
      const diag = data.diagnostics || {}
      const pausedNow = Number(settings.pauseUntil) > (Number(data.now) || Date.now())

      return h('div', { className: ROOT_CLASS },
        styleTag,
        h(Header, {
          status,
          onRefresh: () => { setActionError(''); void load(data.date, true) },
        }),
        h(DateBar, {
          data,
          dates,
          onPrev: () => { setNotice(''); setActionError(''); setSelectedDate(addDayKey(data.date, -1)) },
          onNext: () => { setNotice(''); setActionError(''); setSelectedDate(addDayKey(data.date, 1)) },
          onPick: (value) => { setNotice(''); setActionError(''); setSelectedDate(value) },
          onToday: () => { setNotice(''); setActionError(''); setSelectedDate(data.today) },
        }),
        pausedNow ? h('div', { className: 'dsh-h-banner', style: { marginTop: 10, borderColor: 'var(--dsh-h-warn)' } }, '采集临时暂停至 ' + fmtDateTime(settings.pauseUntil) + '（不写原始记录、自动提醒暂停；到时自动恢复）') : null,
        loadError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { marginTop: 10 } }, '刷新失败：' + loadError) : null,
        actionError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', style: { marginTop: 10 } }, actionError) : null,
        notice ? h('div', { className: 'dsh-h-banner', style: { marginTop: 10 } }, notice) : null,

        h(StatGrid, { agg }),

        h(WeeklyTrend, { weekly: data.weekly, selectedDate: data.date }),

        h(ExperimentCard, {
          experiments: data.experiments,
          today: data.today,
          onResolve: handleResolveExperiment,
          busy: experimentBusy,
        }),

        h(ReportSection, {
          data,
          settings,
          reportData,
          analyzing,
          hasEnough,
          liveError,
          onAnalyze: handleAnalyze,
          detailsOpen,
          onToggleDetails: (e) => setDetailsOpen(Boolean(e.currentTarget && e.currentTarget.open)),
          onCopy: handleCopy,
          copied,
          experiments: data.experiments,
          onAdoptExperiment: handleAdoptExperiment,
          experimentBusy,
          preview,
          previewLoading,
          previewError,
          onOpenPreview: loadPreview,
          onReloadPreview: loadPreview,
        }),

        h(Section, {
          title: '应用时长排行',
          meta: agg.apps && agg.apps.length ? '前 ' + Math.min(8, agg.apps.length) + ' 项' : null,
        },
          (hasEnough || (agg.apps && agg.apps.length))
            ? h(AppRows, { apps: agg.apps })
            : h('div', { className: 'dsh-h-faint' }, '这一天还没有应用记录。今天开启采集后，数据会出现在这里。'),
        ),

        h(Section, {
          title: '意图分类（本机规则）',
          meta: agg.categories && agg.categories.length ? '前 ' + Math.min(8, agg.categories.length) + ' 项' : null,
        },
          agg.categories && agg.categories.length ? h(CategoryRows, { categories: agg.categories }) : h('div', { className: 'dsh-h-faint' }, '还没有分类统计。'),
          agg.categories && agg.categories.length ? h('div', { className: 'dsh-h-faint' }, '按应用名/标题匹配本机规则；私有分类不会进入 AI。规则可在下方设置里改。') : null,
        ),

        h(Section, { title: '主要活动片段' },
          h(TimelineRows, { segments: agg.topSegments || [] }),
          agg.topSegments && agg.topSegments.length ? h('div', { className: 'dsh-h-faint' }, '按停留时长取前 12 段，标题仅显示在本机面板。') : null,
        ),

        h(Section, { title: '搜索活动', meta: '仅本机 · 不调用 AI' },
          h('form', { className: 'dsh-h-actions', onSubmit: handleSearch, style: { gap: 6 } },
            h('input', {
              type: 'search', className: 'dsh-h-input', style: { flex: '1 1 160px', minWidth: 0 },
              placeholder: '搜索应用或标题关键词（例如 代码）', value: searchQuery,
              'aria-label': '搜索活动', onChange: (e) => setSearchQuery(e.target.value),
            }),
            h('button', { type: 'submit', className: 'dsh-h-btn', disabled: searchBusy || !String(searchQuery || '').trim() }, searchBusy ? '搜索中…' : '搜索'),
          ),
          searchError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '搜索失败：' + searchError) : null,
          searchResults ? (searchResults.matches.length === 0
            ? h('div', { className: 'dsh-h-faint' }, '没有匹配的活动（已被排除或被隐私规则 drop 的内容不会被搜到）。')
            : h('div', null,
                h('div', { className: 'dsh-h-faint' }, '匹配 ' + searchResults.totalMatches + ' 段 · 共约 ' + fmtDur(searchResults.totalActiveMs) + (searchResults.totalMatches > searchResults.matches.length ? ' · 显示前 ' + searchResults.matches.length + ' 段' : '')),
                h('div', { className: 'dsh-h-segs', style: { marginTop: 6 } }, searchResults.matches.map((m, i) => h('div', { key: 'sr-' + m.start + '-' + i, className: 'dsh-h-seg' },
                  h('div', { className: 'dsh-h-seg-time' }, fmtClock(m.start) + '–' + fmtClock(m.end)),
                  h('div', { className: 'dsh-h-seg-body' },
                    h('div', { className: 'dsh-h-seg-head' },
                      h('span', { className: 'dsh-h-seg-app', title: m.app }, m.app),
                      m.project && m.project !== '未归属项目' ? h('span', { className: 'dsh-h-faint', style: { fontSize: 11, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: m.project }, '· ' + m.project) : null,
                      h('span', { className: 'dsh-h-seg-dur' }, fmtDur(m.activeMs)),
                    ),
                    m.title ? h('div', { className: 'dsh-h-seg-title', title: m.title }, m.title) : null,
                  ),
                ))),
              ))
            : h('div', { className: 'dsh-h-faint' }, '搜索当前日期（' + data.date + '）的应用名或窗口标题；只在本地匹配，不调用 AI，结果不会写盘。'),
        ),

        h(PortraitSection, { data }),

        h('div', { className: 'dsh-h-foot', style: { paddingTop: 14, marginTop: 16, borderTop: '1px solid ' + C.border } },
          h('div', null, collectorDetail(data)),
          data.collector && data.collector.sync && data.collector.sync.ok === false
            ? h('div', { style: { color: C.error, marginTop: 2 } }, '采集器同步失败：' + (data.collector.sync.error || ''))
            : null,
        ),

        h(SettingsSection, {
          data,
          settings,
          draft,
          diag,
          saving,
          settingsDirty,
          applyDraft,
          reminderTesting,
          onTestReminder: handleTestReminder,
          onMuteReminders: handleMuteReminders,
          onPauseCollection: handlePauseCollection,
          onExport: handleExport,
          exportBusy,
          onClearRaw: handleClearRaw,
          clearBusy,
          onSave: handleSaveSettings,
          onRevert: (s) => setDraft(pickDraft(s)),
          onClearMessages: () => { setActionError(''); setNotice('') },
        }),

        diag.modelTarget === null && !reportData ? h('div', { className: 'dsh-h-faint', style: { marginTop: 12 } }, '提示：生成日报需要先在 DSH 里选择可用的模型。') : null,
      )
    }

    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null } }
      static getDerivedStateFromError(error) { return { error } }
      render() {
        if (this.state.error) {
          return h('div', { className: ROOT_CLASS },
            h('div', { className: 'dsh-h-banner', 'data-tone': 'error' },
              '电脑习惯面板出错：' + String((this.state.error && this.state.error.message) || this.state.error),
            ),
            h('div', { className: 'dsh-h-actions', style: { marginTop: 10 } },
              h('button', { type: 'button', className: 'dsh-h-btn', onClick: () => this.setState({ error: null }) }, '重试'),
            ),
          )
        }
        return this.props.children
      }
    }

    const Body = () => h(Boundary, null, h(Panel))
    const TAB_ID = 'dsh-habit'

    return {
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
          const tabs = injected.get('sidebarRightTabs')
          if (!tabs || typeof tabs.register !== 'function') return
          const disposers = []
          try {
            disposers.push(tabs.register({
              id: TAB_ID,
              kind: TAB_ID,
              keepMounted: true,
              priority: 'extension',
              title: () => '电脑习惯',
              guide: [{ id: TAB_ID, order: 61, title: () => '电脑习惯', icon: HabitIcon }],
            }))
          } catch (error) {
            try { console.warn('[dsh-habit] tab registration failed:', (error && error.message) || error) } catch (ignore) { /* ignore */ }
            return
          }
          try {
            disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, Body)))
            disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, () =>
              h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h(HabitIcon, { size: 16 }), h('span', { style: { fontSize: 12 } }, '电脑习惯')),
            )))
          } catch (error) {
            try { console.warn('[dsh-habit] slot registration failed:', (error && error.message) || error) } catch (ignore) { /* ignore */ }
          }
          return () => {
            for (const dispose of disposers) {
              try { if (typeof dispose === 'function') dispose() } catch (ignore) { /* ignore */ }
            }
          }
        }))
      },
    }
  },
})

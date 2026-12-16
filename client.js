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
      '@media (prefers-reduced-motion:reduce){.dsh-habit-root *{transition-duration:.1ms!important;animation-duration:.1ms!important}}',
      /* ---- 2026-12 UI refactor: readable tokens, consistent surfaces, view tabs, charts ---- */
      '.dsh-habit-root{--dsh-h-tertiary:var(--dsw-alias-label-tertiary,#5b6472);--dsh-h-error:var(--dsw-alias-label-error,#b42318);--dsh-h-warn:var(--dsw-alias-state-warn-primary,#8a5a00);',
      '--dsh-h-viz-1:var(--dsw-alias-brand-primary,#3b82f6);--dsh-h-viz-2:#14b8a6;--dsh-h-viz-3:#8b5cf6;--dsh-h-viz-4:#f59e0b;--dsh-h-viz-5:#ec4899;--dsh-h-viz-other:#94a3b8;',
      'padding:14px 14px 36px;font-size:13px;line-height:1.55}',
      '.dsh-h-faint{color:var(--dsh-h-secondary);font-size:11.5px;line-height:1.55}',
      '.dsh-h-title{font-size:16px;font-weight:700;letter-spacing:0}',
      '.dsh-h-mark{width:32px;height:32px;border-radius:10px}',
      '.dsh-h-btn{min-height:30px;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:500}',
      '.dsh-h-btn[data-variant="quiet"]{padding:4px 8px;min-height:28px}',
      '.dsh-h-icon-btn{width:30px;height:30px;border-radius:8px}',
      '.dsh-h-datebar{border-radius:10px}',
      '.dsh-h-input,.dsh-h-select,.dsh-h-textarea{font-size:12.5px;border-radius:8px;padding:6px 9px}',
      '.dsh-h-input,.dsh-h-select{min-height:32px}',
      '.dsh-h-textarea{min-height:68px}',
      '.dsh-h-section{padding-top:20px;margin-top:20px}',
      '.dsh-h-section-head{min-height:24px}',
      '.dsh-h-empty{border-radius:12px;padding:12px;background:var(--dsh-h-panel);background:color-mix(in srgb,var(--dsh-h-sunken) 42%,var(--dsh-h-panel))}',
      '.dsh-h-empty--slim{padding:10px 12px}',
      '.dsh-h-empty-title{font-size:12.5px;font-weight:600;color:var(--dsh-h-primary)}',
      '.dsh-h-group-title{font-size:11.5px;letter-spacing:.02em;color:var(--dsh-h-secondary)}',
      '.dsh-h-portrait{gap:12px}',
      '.dsh-h-goal-row{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}',
      '.dsh-h-goal-text{flex:1 1 150px;min-width:0;overflow-wrap:anywhere;font-size:12.5px;line-height:1.55}',
      '.dsh-h-goal-text.is-done{text-decoration:line-through;opacity:.62}',
      '.dsh-h-goal-confirm{font-size:11.5px;color:var(--dsh-h-warn);white-space:nowrap}',
      /* view tabs */
      '.dsh-h-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:12px;padding:4px;border-radius:12px;background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border)}',
      '.dsh-h-tab{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:4px 5px;border:0;border-radius:9px;background:transparent;color:var(--dsh-h-secondary);font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background-color .12s ease,color .12s ease}',
      '.dsh-h-tab:hover{color:var(--dsh-h-primary);background:var(--dsh-h-hover)}',
      '.dsh-h-tab.is-active{background:var(--dsh-h-brand);color:var(--dsh-h-on-brand);box-shadow:0 1px 2px rgba(0,0,0,.12)}',
      '.dsh-h-tab:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:2px}',
      '.dsh-h-tab-badge{display:inline-flex;align-items:center;justify-content:center;min-width:15px;height:15px;padding:0 4px;border-radius:999px;font-size:9.5px;font-weight:700;line-height:1;background:rgba(127,127,127,.2);color:inherit}',
      '.dsh-h-tab.is-active .dsh-h-tab-badge{background:rgba(255,255,255,.25)}',
      '.dsh-h-view{display:flex;flex-direction:column;gap:0;min-width:0;margin-top:2px}',
      '.dsh-h-view>*{flex-shrink:0}',
      '.dsh-h-view>.dsh-h-card{margin-top:14px}',
      '.dsh-h-card{border:1px solid var(--dsh-h-border);border-radius:12px;padding:12px;min-width:0;background:var(--dsh-h-panel);background:color-mix(in srgb,var(--dsh-h-sunken) 42%,var(--dsh-h-panel))}',
      /* charts: rhythm + week */
      '.dsh-h-viz{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.dsh-h-viz-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}',
      '.dsh-h-viz-title{font-size:12.5px;font-weight:600;line-height:1.45;color:var(--dsh-h-primary)}',
      '.dsh-h-viz-meta{font-size:11.5px;line-height:1.45;color:var(--dsh-h-secondary);overflow-wrap:anywhere;text-align:right}',
      '.dsh-h-viz-body{display:flex;gap:6px;align-items:stretch;min-width:0}',
      '.dsh-h-viz-y{width:30px;flex:none;display:flex;flex-direction:column;justify-content:space-between;padding:1px 0 30px;font-size:10.5px;line-height:1;color:var(--dsh-h-secondary);text-align:right;white-space:nowrap}',
      '.dsh-h-viz-plot{position:relative;flex:1;min-width:0;height:120px}',
      '.dsh-h-week-viz .dsh-h-viz-plot{height:138px}',
      '.dsh-h-viz-grid{position:absolute;left:0;right:0;top:0;height:86px;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none}',
      '.dsh-h-viz-grid>i{display:block;height:0;border-top:1px dashed var(--dsh-h-border)}',
      '.dsh-h-viz-grid>i:last-child{border-top-style:solid;border-top-color:var(--dsh-h-border-strong)}',
      '.dsh-h-rhythm-cols{position:relative;z-index:1;display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:2px;height:120px;min-width:0}',
      '.dsh-h-rhythm-col{appearance:none;-webkit-appearance:none;border:0;background:transparent;padding:0;margin:0;min-width:0;height:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;cursor:pointer;border-radius:4px;position:relative;font:inherit;color:inherit;outline:0}',
      '.dsh-h-rhythm-col.is-night{background:var(--dsh-h-sunken);background:color-mix(in srgb,var(--dsh-h-sunken) 78%,transparent)}',
      '.dsh-h-rhythm-col:hover,.dsh-h-rhythm-col.is-active{background:color-mix(in srgb,var(--dsh-h-brand) 12%,transparent)}',
      '.dsh-h-rhythm-col.is-peak .dsh-h-rhythm-bar-active{box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}',
      '.dsh-h-rhythm-col:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:-2px;border-radius:4px}',
      '.dsh-h-rhythm-bars{width:100%;max-width:18px;height:86px;display:flex;flex-direction:column-reverse;justify-content:flex-start;overflow:hidden;border-radius:2px 2px 0 0}',
      '.dsh-h-rhythm-bar-active{display:block;width:100%;background:var(--dsh-h-brand);min-height:0}',
      '.dsh-h-rhythm-bar-idle{display:block;width:100%;background:var(--dsh-h-border);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--dsh-h-secondary) 40%,transparent) 0 2px,transparent 2px 5px);min-height:0}',
      '.dsh-h-rhythm-switch-track{position:relative;display:block;width:100%;height:12px;margin-top:2px}',
      '.dsh-h-rhythm-switch-track>i{position:absolute;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--dsh-h-viz-2);font-style:normal}',
      '.dsh-h-rhythm-x{display:block;height:14px;line-height:14px;font-size:10px;color:var(--dsh-h-secondary);white-space:nowrap;pointer-events:none;overflow:visible}',
      '.dsh-h-week-cols{position:relative;z-index:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;height:138px;min-width:0}',
      '.dsh-h-week-col{appearance:none;border:0;background:transparent;padding:0;margin:0;min-width:0;height:138px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;cursor:pointer;border-radius:6px;position:relative;font:inherit;color:inherit;outline:0}',
      '.dsh-h-week-col:hover,.dsh-h-week-col.is-active{background:var(--dsh-h-sunken);background:color-mix(in srgb,var(--dsh-h-brand) 9%,transparent)}',
      '.dsh-h-week-col:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:-2px}',
      '.dsh-h-week-bars{width:100%;height:86px;display:flex;align-items:flex-end;justify-content:center}',
      '.dsh-h-week-bar{position:relative;display:block;width:min(22px,72%);background:var(--dsh-h-brand);background:color-mix(in srgb,var(--dsh-h-brand) 30%,transparent);border-radius:3px 3px 0 0;overflow:hidden}',
      '.dsh-h-week-focus{position:absolute;left:0;right:0;bottom:0;display:block;background:var(--dsh-h-brand);border-radius:2px 2px 0 0}',
      '.dsh-h-week-empty{display:block;width:8px;height:2px;border-radius:2px;background:var(--dsh-h-border-strong);margin-bottom:0}',
      '.dsh-h-week-switch-track{position:relative;display:block;width:100%;height:12px;margin-top:6px}',
      '.dsh-h-week-switch-track>i{position:absolute;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--dsh-h-viz-2);font-style:normal}',
      '.dsh-h-week-day{display:block;margin-top:4px;font-size:10.5px;line-height:1.35;color:var(--dsh-h-secondary);text-align:center;white-space:nowrap}',
      '.dsh-h-week-day.is-active{color:var(--dsh-h-brand);font-weight:700}',
      '.dsh-h-viz-readout{min-height:20px;font-size:11.5px;line-height:1.55;color:var(--dsh-h-secondary);overflow-wrap:anywhere;background:var(--dsh-h-sunken);border-radius:8px;padding:5px 8px}',
      '.dsh-h-viz-legend{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:11px;line-height:1.5;color:var(--dsh-h-secondary)}',
      '.dsh-h-leg{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}',
      '.dsh-h-leg-swatch{display:inline-block;width:9px;height:9px;border-radius:2px;flex:none}',
      '.dsh-h-leg-swatch.is-active{background:var(--dsh-h-brand)}',
      '.dsh-h-leg-swatch.is-tint{background:color-mix(in srgb,var(--dsh-h-brand) 30%,transparent);border:1px solid var(--dsh-h-brand)}',
      '.dsh-h-leg-swatch.is-focus{background:var(--dsh-h-brand)}',
      '.dsh-h-leg-swatch.is-idle{background:var(--dsh-h-border);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--dsh-h-secondary) 40%,transparent) 0 2px,transparent 2px 5px)}',
      '.dsh-h-leg-swatch.is-night{background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border)}',
      '.dsh-h-leg-dot{display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--dsh-h-viz-2);flex:none}',
      '.dsh-h-leg-line{display:inline-block;width:10px;height:0;border-top:1px dashed var(--dsh-h-secondary);flex:none}',
      '.dsh-h-viz-foot{font-size:11px;line-height:1.55;color:var(--dsh-h-secondary);overflow-wrap:anywhere}',
      /* rank bars + segmented */
      '.dsh-h-rank-list{display:flex;flex-direction:column;gap:9px;min-width:0;margin-top:2px}',
      '.dsh-h-rank-row{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.dsh-h-rank-head{display:flex;align-items:baseline;gap:6px;min-width:0;font-size:12.5px;line-height:1.45}',
      '.dsh-h-rank-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}',
      '.dsh-h-rank-tag{flex:none;font-size:10px;line-height:1.55;padding:0 5px;border-radius:999px;border:1px solid var(--dsh-h-border);color:var(--dsh-h-secondary);background:var(--dsh-h-panel);white-space:nowrap}',
      '.dsh-h-rank-tag[data-tone="warn"]{color:var(--dsh-h-warn);border-color:var(--dsh-h-warn);border-color:color-mix(in srgb,var(--dsh-h-warn) 35%,var(--dsh-h-border))}',
      '.dsh-h-rank-val{flex:none;font-size:11.5px;color:var(--dsh-h-secondary);white-space:nowrap;margin-left:auto}',
      '.dsh-h-rank-track{height:5px;border-radius:999px;background:var(--dsh-h-sunken);overflow:hidden}',
      '.dsh-h-rank-fill{display:block;height:100%;border-radius:999px}',
      '.dsh-h-rank-row.is-muted .dsh-h-rank-name{color:var(--dsh-h-secondary)}',
      '.dsh-h-segmented{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:9px;background:var(--dsh-h-sunken);border:1px solid var(--dsh-h-border);max-width:100%;flex-wrap:wrap}',
      '.dsh-h-seg-btn{appearance:none;border:0;background:transparent;color:var(--dsh-h-secondary);font:inherit;font-size:11.5px;font-weight:600;min-height:26px;padding:2px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}',
      '.dsh-h-seg-btn:hover{color:var(--dsh-h-primary)}',
      '.dsh-h-seg-btn.is-active{background:var(--dsh-h-brand);color:var(--dsh-h-on-brand)}',
      /* activity lanes + focus bars */
      '.dsh-h-lanes{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.dsh-h-lane-row{display:flex;align-items:center;gap:6px;min-width:0;height:22px}',
      '.dsh-h-lane-label{width:62px;flex:none;font-size:11px;line-height:1.3;color:var(--dsh-h-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-lane-track{position:relative;flex:1;min-width:0;height:14px;background:var(--dsh-h-sunken);border-radius:4px;overflow:hidden}',
      '.dsh-h-lane-grid{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 24.6%,var(--dsh-h-border) 25%,transparent 25.4%,transparent 49.6%,var(--dsh-h-border) 50%,transparent 50.4%,transparent 74.6%,var(--dsh-h-border) 75%,transparent 75.4%)}',
      '.dsh-h-lane-seg{position:absolute;top:3px;height:8px;min-width:2px;border:0;border-radius:3px;background:var(--dsh-h-brand);opacity:.86;cursor:pointer;padding:0;margin:0;appearance:none}',
      '.dsh-h-lane-seg:hover,.dsh-h-lane-seg.is-active{opacity:1;box-shadow:0 0 0 1.5px var(--dsh-h-panel),0 0 0 2.5px var(--dsh-h-brand);z-index:2}',
      '.dsh-h-lane-seg:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:1px;z-index:3}',
      '.dsh-h-lane-now{position:absolute;top:0;bottom:0;width:0;border-left:1px dashed var(--dsh-h-secondary);pointer-events:none;z-index:2}',
      '.dsh-h-lane-axis{display:flex;gap:6px;align-items:center;min-width:0;margin-top:1px}',
      '.dsh-h-lane-axis-spacer{width:62px;flex:none}',
      '.dsh-h-lane-axis-track{flex:1;min-width:0;display:flex;justify-content:space-between;font-size:10px;color:var(--dsh-h-secondary);line-height:1.4;padding:0 1px}',
      '.dsh-h-focus-list{display:flex;flex-direction:column;gap:10px}',
      '.dsh-h-focus-row{display:flex;flex-direction:column;gap:4px;min-width:0;border-radius:6px}',
      '.dsh-h-focus-head{display:flex;align-items:baseline;gap:6px;min-width:0;font-size:12px;line-height:1.45}',
      '.dsh-h-focus-period{flex:none;font-size:10.5px;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-focus-track{position:relative;height:7px;border-radius:999px;background:var(--dsh-h-sunken);overflow:visible}',
      '.dsh-h-focus-fill{display:block;height:100%;border-radius:999px;background:var(--dsh-h-brand)}',
      '.dsh-h-focus-median{position:absolute;top:-2px;bottom:-2px;width:0;border-left:1px dashed var(--dsh-h-secondary);opacity:.9;pointer-events:none}',
      '.dsh-h-summary.is-clamped{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}',
      '.dsh-h-chips{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:6px}',
      '.dsh-h-chip{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;border:1px solid var(--dsh-h-border);background:var(--dsh-h-sunken);font-size:10.5px;line-height:1.7;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-settings-group{border-top:1px solid var(--dsh-h-border)}',
      '.dsh-h-settings-group-head{appearance:none;display:flex;align-items:center;gap:8px;width:100%;padding:11px 2px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:6px}',
      '.dsh-h-settings-group-head:hover{background:var(--dsh-h-hover)}',
      '.dsh-h-settings-group-title{flex:none;font-size:12.5px;font-weight:700;color:var(--dsh-h-primary)}',
      '.dsh-h-settings-group-summary{flex:1;min-width:0;font-size:11px;color:var(--dsh-h-secondary);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-h-settings-chevron{flex:none;font-size:11px;color:var(--dsh-h-secondary)}',
      '.dsh-h-settings-group-body{display:flex;flex-direction:column;gap:10px;padding:2px 0 12px}',
      '.dsh-h-base-list{display:flex;flex-direction:column;gap:10px}',
      '.dsh-h-base-metric{display:flex;flex-direction:column;gap:5px}',
      '.dsh-h-base-title{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--dsh-h-primary)}',
      '.dsh-h-base-today{font-weight:500;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-base-bars{display:flex;flex-direction:column;gap:3px}',
      '.dsh-h-base-bar-row{display:flex;align-items:center;gap:6px;min-width:0;font-size:11px;color:var(--dsh-h-secondary);height:18px}',
      '.dsh-h-base-bar-label{width:40px;flex:none;white-space:nowrap}',
      '.dsh-h-base-track{flex:1;min-width:0;height:6px;border-radius:999px;background:var(--dsh-h-sunken);overflow:hidden}',
      '.dsh-h-base-fill{display:block;height:100%;border-radius:999px;background:var(--dsh-h-brand)}',
      '.dsh-h-base-fill.is-yesterday{background:var(--dsh-h-viz-other)}',
      '.dsh-h-base-fill.is-avg{background:var(--dsh-h-brand);background:color-mix(in srgb,var(--dsh-h-brand) 35%,transparent);border:1px solid var(--dsh-h-brand)}',
      '.dsh-h-base-val{flex:none;min-width:58px;text-align:right;white-space:nowrap;color:var(--dsh-h-secondary)}',
      '.dsh-h-base-daily{display:flex;flex-direction:column;gap:4px;margin-top:2px}',
      '.dsh-h-base-daily-cols{display:flex;align-items:flex-end;gap:6px;height:46px;padding:2px 2px 0;border-bottom:1px solid var(--dsh-h-border)}',
      '.dsh-h-base-daily-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px}',
      '.dsh-h-base-daily-track{flex:1;width:100%;max-width:16px;display:flex;align-items:flex-end;background:var(--dsh-h-sunken);border-radius:2px;overflow:hidden}',
      '.dsh-h-base-daily-track>span{display:block;width:100%;background:var(--dsh-h-brand);border-radius:2px 2px 0 0}',
      '.dsh-h-base-daily-day{font-size:9.5px;line-height:1.2;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-exp-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.dsh-h-exp-dots{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-height:16px}',
      '.dsh-h-exp-dot{display:inline-block;width:11px;height:11px;border-radius:50%;flex:none;background:var(--dsh-h-brand);cursor:default;outline:0}',
      '.dsh-h-exp-dot[data-result="skipped"]{background:transparent;border:2px solid var(--dsh-h-viz-other)}',
      '.dsh-h-exp-dot:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:2px}',
      '.dsh-h-selfchart{display:flex;align-items:flex-end;gap:8px;height:92px;padding:4px 2px 0;border-bottom:1px solid var(--dsh-h-border)}',
      '.dsh-h-self-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;border-radius:4px}',
      '.dsh-h-self-col:focus-visible{outline:2px solid var(--dsh-h-brand);outline-offset:1px}',
      '.dsh-h-self-bars{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:3px;padding:0 2px}',
      '.dsh-h-self-bar{display:block;width:8px;max-width:35%;border-radius:2px 2px 0 0;min-height:0}',
      '.dsh-h-self-bar.is-energy{background:var(--dsh-h-brand)}',
      '.dsh-h-self-bar.is-sat{background:var(--dsh-h-viz-2)}',
      '.dsh-h-self-week{font-size:9.5px;line-height:1.25;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-self-nums{font-size:9.5px;line-height:1.25;color:var(--dsh-h-secondary);white-space:nowrap}',
      '.dsh-h-heat{display:flex;flex-direction:column;gap:2px}',
      '.dsh-h-heat-row{display:flex;align-items:center;gap:4px;min-width:0}',
      '.dsh-h-heat-day{width:14px;flex:none;font-size:10px;line-height:1.4;color:var(--dsh-h-secondary);text-align:center}',
      '.dsh-h-heat-cells{flex:1;min-width:0;display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:2px}',
      '.dsh-h-heat-cell{display:block;width:100%;aspect-ratio:1/1;max-height:13px;border-radius:2px;background:var(--dsh-h-sunken)}',
      '.dsh-h-heat-cell.lvl-1{background:color-mix(in srgb,var(--dsh-h-brand) 20%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-cell.lvl-2{background:color-mix(in srgb,var(--dsh-h-brand) 38%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-cell.lvl-3{background:color-mix(in srgb,var(--dsh-h-brand) 60%,var(--dsh-h-sunken))}',
      '.dsh-h-heat-cell.lvl-4{background:var(--dsh-h-brand)}',
      '.dsh-h-heat-axis{display:flex;align-items:center;gap:4px;padding-left:0;margin-top:1px}',
      '.dsh-h-heat-ticks{flex:1;min-width:0;display:flex;justify-content:space-between;font-size:9.5px;line-height:1.3;color:var(--dsh-h-secondary);padding:0 1px}',
      '.dsh-h-btn[data-variant="danger"]{background:var(--dsh-h-error);border-color:transparent;color:#fff;font-weight:600}',
      '.dsh-h-btn[data-variant="danger"]:hover:not(:disabled){background:var(--dsh-h-error);filter:brightness(.94)}',
      '.dsh-h-skeleton{display:flex;flex-direction:column;gap:8px}',
      '.dsh-h-skel-line{height:12px;border-radius:999px;background:var(--dsh-h-sunken);width:55%}',
      '.dsh-h-skel-line.w60{width:60%}',
      '.dsh-h-skel-block{height:54px;border-radius:8px;background:var(--dsh-h-sunken);opacity:.8}',
      '.dsh-h-skel-block.short{height:36px}',
      '.dsh-h-save-feedback{margin-top:8px;padding:6px 9px;border-radius:8px;font-size:11.5px;line-height:1.5;border:1px solid var(--dsh-h-border);background:var(--dsh-h-sunken);overflow-wrap:anywhere}',
      '.dsh-h-save-feedback.is-ok{color:var(--dsh-h-primary);border-color:var(--dsh-h-viz-2)}',
      '.dsh-h-save-feedback.is-error{color:var(--dsh-h-error);border-color:var(--dsh-h-error)}',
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
    /* ---- chart helpers (pure) ---- */
    function vizNum(v) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0 }
    function fmtShort(ms) {
      const m = Math.max(0, Math.round(vizNum(ms) / 60000))
      if (m === 0) return '0'
      if (m < 60) return m + '分'
      const h = m / 60
      return (h >= 10 || Number.isInteger(h) ? String(Math.round(h)) : h.toFixed(1)) + '时'
    }
    function niceTimeMax(ms) {
      const steps = [5, 10, 15, 30, 60, 90, 120, 180, 240, 360, 480, 720, 1440].map((m) => m * 60000)
      const v = vizNum(ms)
      if (v <= 0) return 0
      for (const s of steps) if (s >= v) return s
      return Math.ceil(v / 3600000) * 3600000
    }
    function fmtShare(ms, total) {
      const a = vizNum(ms); const t = vizNum(total)
      if (a <= 0 || t <= 0) return '0%'
      const p = a / t
      return p < 0.005 ? '<1%' : Math.round(p * 100) + '%'
    }
    function hourRange(hour) {
      const hh = Number(hour) || 0
      return String(hh).padStart(2, '0') + ':00–' + (hh >= 23 ? '24:00' : String(hh + 1).padStart(2, '0') + ':00')
    }
    function weekdayChar(dateKey) {
      const p = String(dateKey || '').split('-').map(Number)
      if (p.length !== 3 || p.some((n) => !Number.isFinite(n))) return ''
      return '日一二三四五六'[new Date(p[0], p[1] - 1, p[2]).getDay()] || ''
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

    function RhythmChart(props) {
      const mode = props.mode === 'window' ? 'window' : 'day'
      const raw = Array.from({ length: 24 }, (_, i) => {
        const src = Array.isArray(props.hours) ? props.hours[i] : null
        if (mode === 'window') {
          const ms = typeof src === 'number' ? src : (src && typeof src === 'object' ? src.activeMs : 0)
          return { activeMs: vizNum(ms), idleMs: 0, switches: 0 }
        }
        return { activeMs: vizNum(src && src.activeMs), idleMs: vizNum(src && src.idleMs), switches: vizNum(src && src.switches) }
      })
      const hasAny = raw.some((h) => h.activeMs > 0 || h.idleMs > 0)
      const yMax = niceTimeMax(Math.max(0, ...raw.map((h) => (mode === 'day' ? h.activeMs + h.idleMs : h.activeMs))))
      const totalActive = raw.reduce((s, h) => s + h.activeMs, 0)
      const totalIdle = raw.reduce((s, h) => s + h.idleMs, 0)
      const totalRecorded = totalActive + totalIdle
      const maxSw = Math.max(0, ...raw.map((h) => h.switches))
      let peak = -1
      raw.forEach((h, i) => { if (h.activeMs > 0 && (peak < 0 || h.activeMs > raw[peak].activeMs)) peak = i })
      let nightMs = 0
      raw.forEach((h, i) => { if (i >= 22 || i < 6) nightMs += h.activeMs })
      const [active, setActive] = React.useState(null)
      const [pinned, setPinned] = React.useState(false)
      if (!hasAny) {
        return h('div', { className: 'dsh-h-empty' },
          h('div', { className: 'dsh-h-empty-title' }, mode === 'window' ? '这个区间还没有小时明细' : '这一天还没有节律记录'),
          h('div', { className: 'dsh-h-faint' }, mode === 'window' ? '近 7 天/近 4 周的小时节律需要每日快照中的小时明细。' : '开启采集后，每个小时的使用时长会出现在这里。'),
        )
      }
      function describe(i) {
        if (i === null || i === undefined || !raw[i]) return ''
        const h = raw[i]
        if (mode === 'window') {
          const days = vizNum(props.hourlyDays) || 1
          return hourRange(i) + ' · 累计活跃 ' + fmtDur(h.activeMs) + ' · 日均 ' + fmtDur(h.activeMs / Math.max(1, days)) + ' · 来自 ' + (vizNum(props.hourlyDays) || 0) + ' 天小时明细'
        }
        return hourRange(i) + ' · 活跃 ' + fmtDur(h.activeMs) + ' · 空闲 ' + fmtDur(h.idleMs) + ' · 切换 ' + Math.round(h.switches) + ' 次'
      }
      const peakText = peak >= 0 ? '峰值 ' + hourRange(peak) + ' · ' + fmtDur(raw[peak].activeMs) : '无活跃记录'
      const summary = mode === 'window'
        ? '累计活跃 ' + fmtDur(totalActive) + (vizNum(props.hourlyDays) ? ' · 小时明细来自 ' + vizNum(props.hourlyDays) + '/' + (vizNum(props.daysWithData) || vizNum(props.hourlyDays)) + ' 天' : '') + ' · ' + peakText
        : '活跃 ' + fmtDur(totalActive) + ' · 空闲 ' + fmtDur(totalIdle) + (totalRecorded > 0 ? ' · 活跃占记录 ' + Math.round(totalActive / totalRecorded * 100) + '%' : '') + ' · ' + peakText
      const readout = active !== null && raw[active] ? describe(active) : summary
      return h('div', { className: 'dsh-h-viz', 'data-mode': mode },
        h('div', { className: 'dsh-h-viz-head' },
          h('div', { className: 'dsh-h-viz-title' }, props.title || (mode === 'window' ? '窗口节律 · 24 小时' : '今日节律 · 24 小时')),
          h('div', { className: 'dsh-h-viz-meta' }, props.meta || peakText),
        ),
        h('div', { className: 'dsh-h-viz-body' },
          h('div', { className: 'dsh-h-viz-y', 'aria-hidden': 'true' },
            h('span', null, fmtShort(yMax)), h('span', null, fmtShort(yMax / 2)), h('span', null, '0'),
          ),
          h('div', { className: 'dsh-h-viz-plot' },
            h('div', { className: 'dsh-h-viz-grid', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
            h('div', { className: 'dsh-h-rhythm-cols' + (mode === 'window' ? ' is-window' : ''), role: 'group', 'aria-label': props.ariaLabel || '24 小时节律图' }, raw.map((hd, hour) => {
              const isNight = hour >= 22 || hour < 6
              const isNow = mode === 'day' && props.nowHour === hour
              const activeH = yMax > 0 ? Math.min(100, (hd.activeMs / yMax) * 100) : 0
              const idleH = yMax > 0 ? Math.min(100, (hd.idleMs / yMax) * 100) : 0
              const desc = describe(hour)
              return h('button', {
                type: 'button', key: 'rh-' + hour,
                className: 'dsh-h-rhythm-col' + (isNight ? ' is-night' : '') + (active === hour ? ' is-active' : '') + (peak === hour ? ' is-peak' : '') + (isNow ? ' is-now' : ''),
                'aria-label': desc, title: desc,
                onMouseEnter: () => { if (!pinned) setActive(hour) },
                onMouseLeave: () => { if (!pinned) setActive(null) },
                onFocus: () => setActive(hour),
                onBlur: () => { setPinned(false); setActive(null) },
                onClick: () => { setPinned(true); setActive(hour) },
              },
                h('span', { className: 'dsh-h-rhythm-bars', 'aria-hidden': 'true' },
                  mode === 'day' ? h('span', { className: 'dsh-h-rhythm-bar-idle', style: { height: idleH + '%' } }) : null,
                  h('span', { className: 'dsh-h-rhythm-bar-active', style: { height: activeH + '%' } }),
                ),
                mode === 'day' && maxSw > 0 ? h('span', { className: 'dsh-h-rhythm-switch-track', 'aria-hidden': 'true' },
                  h('i', { style: { bottom: Math.round((hd.switches / maxSw) * 10) + 'px', opacity: hd.switches > 0 ? 1 : 0 } }),
                ) : null,
                h('span', { className: 'dsh-h-rhythm-x', 'aria-hidden': 'true' }, hour % 6 === 0 ? String(hour).padStart(2, '0') : ''),
              )
            })),
          ),
        ),
        h('div', { className: 'dsh-h-viz-readout', 'aria-live': 'polite' }, readout),
        h('div', { className: 'dsh-h-viz-legend', 'aria-hidden': 'true' },
          mode === 'day' ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-active' }), '活跃') : h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-active' }), '累计活跃'),
          mode === 'day' ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-idle' }), '空闲') : null,
          mode === 'day' && maxSw > 0 ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-dot' }), '切换') : null,
          h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-night' }), '夜间 22–06'),
        ),
        mode === 'window' ? h('div', { className: 'dsh-h-viz-foot' }, '夜间（22:00–06:00）活跃 ' + fmtDur(nightMs) + '，占小时明细活跃的 ' + (totalActive > 0 ? Math.round(nightMs / totalActive * 100) : 0) + '%' + (vizNum(props.lateNightDays) ? ' · 深夜活跃日（≥30 分钟）' + vizNum(props.lateNightDays) + ' 天' : '')) : null,
        props.footnote ? h('div', { className: 'dsh-h-viz-foot' }, props.footnote) : null,
      )
    }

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

    function RankBars(props) {
      const kind = props.kind || 'app'
      const items = Array.isArray(props.items) ? props.items : []
      const total = vizNum(props.totalMs) || items.reduce((s, it) => s + vizNum(it && it.activeMs), 0)
      if (items.length === 0 || total <= 0) {
        return h('div', { className: 'dsh-h-empty dsh-h-empty--slim' }, props.emptyText || '暂无明细')
      }
      const topN = 7
      const rows = items.slice(0, topN).map((it) => {
        const name = kind === 'app' ? String((it && it.app) || '（未知应用）') : String((it && it.name) || '（未命名）')
        const tags = []
        if (kind === 'category') {
          if (it.private) tags.push({ text: '私有 · 不进 AI', tone: 'warn' })
          if (it.uncategorized) tags.push({ text: '未分类', tone: 'muted' })
        }
        if (kind === 'project' && it.unassigned) tags.push({ text: '未归属', tone: 'muted' })
        if (kind === 'app' && vizNum(it.titleCount) > 0) tags.push({ text: String(Math.round(vizNum(it.titleCount))) + ' 个标题', tone: 'muted' })
        return { name, activeMs: vizNum(it.activeMs), tags, muted: false, unassigned: kind === 'project' && it.unassigned === true }
      })
      const rest = items.slice(topN)
      if (rest.length > 0) {
        rows.push({ name: '其他（' + rest.length + ' 项）', activeMs: rest.reduce((s, it) => s + vizNum(it && it.activeMs), 0), tags: [], muted: true })
      }
      return h('div', { className: 'dsh-h-rank-list', role: 'list', 'aria-label': props.ariaLabel || '排行明细' }, rows.map((row, idx) => {
        const pct = total > 0 ? Math.min(100, row.activeMs / total * 100) : 0
        const color = row.muted || row.unassigned ? 'var(--dsh-h-viz-other)'
          : kind === 'category' ? 'var(--dsh-h-viz-' + ((idx % 5) + 1) + ')'
            : kind === 'project' ? 'var(--dsh-h-viz-2)' : 'var(--dsh-h-viz-1)'
        const value = fmtDur(row.activeMs) + ' · ' + fmtShare(row.activeMs, total)
        const tip = row.name + ' · ' + value + (row.tags.length ? ' · ' + row.tags.map((t) => t.text).join(' / ') : '')
        return h('div', { key: 'rank-' + idx, className: 'dsh-h-rank-row' + (row.muted ? ' is-muted' : ''), role: 'listitem', title: tip },
          h('div', { className: 'dsh-h-rank-head' },
            h('span', { className: 'dsh-h-rank-name', title: row.name }, row.name),
            row.tags.map((t, ti) => h('span', { key: 'tag-' + ti, className: 'dsh-h-rank-tag', 'data-tone': t.tone }, t.text)),
            h('span', { className: 'dsh-h-rank-val' }, value),
          ),
          h('div', { className: 'dsh-h-rank-track', 'aria-hidden': 'true' },
            row.activeMs > 0 ? h('span', { className: 'dsh-h-rank-fill', style: { width: pct + '%', minWidth: '2px', background: color } }) : null,
          ),
        )
      }))
    }

    function DistributionCard(props) {
      const agg = props.agg || {}
      const [tab, setTab] = useState('app')
      const cfg = {
        app: { label: '应用', items: agg.apps || [], empty: '这一天还没有应用记录。', foot: '前 7 项 + 其他；按活跃总时长占比；空档不估算。' },
        category: { label: '分类', items: agg.categories || [], empty: '还没有分类统计。', foot: '按本机分类规则匹配；private 分类不进 AI；未分类可在下方设置「分类规则工作台」补充。' },
        project: { label: '项目', items: agg.projects || [], empty: '还没有项目记录。', foot: '按设置「项目规则」匹配；未归属的时间可到下方设置「规则 → 项目规则」里补充映射。' },
      }[tab] || { label: '应用', items: agg.apps || [], empty: '暂无明细', foot: '' }
      return h(Section, { title: '时间分布', meta: '应用 / 分类 / 项目' },
        h('div', { className: 'dsh-h-segmented', role: 'tablist', 'aria-label': '时间分布维度' },
          ['app', 'category', 'project'].map((key) => h('button', {
            key: 'dist-' + key, type: 'button', role: 'tab', 'aria-selected': tab === key ? 'true' : 'false',
            className: 'dsh-h-seg-btn' + (tab === key ? ' is-active' : ''), onClick: () => setTab(key),
          }, cfgFor(key)))),
        h(RankBars, { kind: tab, items: cfg.items, totalMs: agg.activeMs, emptyText: cfg.empty }),
        h('div', { className: 'dsh-h-viz-foot' }, cfg.foot),
      )
      function cfgFor(key) {
        return key === 'app' ? '应用' : key === 'category' ? '分类' : '项目'
      }
    }

    function ActivityLanesChart(props) {
      const agg = props.agg || {}
      const timeline = Array.isArray(agg.timeline) ? agg.timeline : []
      const [activeSeg, setActiveSeg] = React.useState(null)
      const [pinned, setPinned] = React.useState(false)
      if (timeline.length === 0) {
        return h(Section, { title: '活动时间带', meta: '仅本机' }, h('div', { className: 'dsh-h-empty dsh-h-empty--slim' }, '这一天还没有主要活动片段。'))
      }
      const date = String(props.date || '')
      const parts = date.split('-').map(Number)
      const dayStart = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0).getTime()
      const dayMs = 24 * 3600000
      const allApps = Array.isArray(agg.apps) ? agg.apps.map((a) => a.app) : []
      const apps = allApps.slice(0, 5).filter((app) => timeline.some((s) => s.app === app))
      for (const s of timeline) { if (apps.length >= 5) break; if (s && s.app && !apps.includes(s.app)) apps.push(s.app) }
      const now = Number(props.now) || 0
      const nowPct = props.date === props.today && now >= dayStart && now <= dayStart + dayMs ? ((now - dayStart) / dayMs) * 100 : null
      const rows = apps.map((app) => ({ app, segs: timeline.filter((s) => s.app === app) }))
      const active = activeSeg !== null ? timeline[activeSeg] : null
      const span = (agg.firstActiveAt && agg.lastActiveAt) ? fmtClock(agg.firstActiveAt) + '–' + fmtClock(agg.lastActiveAt) : ''
      const readout = active
        ? fmtClock(active.start) + '–' + fmtClock(active.end) + ' · ' + active.app + (active.title ? ' · ' + active.title : '') + ' · ' + fmtDur(active.activeMs) + (active.project && active.project !== '未归属项目' ? ' · ' + active.project : '')
        : '显示活跃前 ' + apps.length + ' 的应用 · 共 ' + timeline.length + ' 段' + (vizNum(agg.segmentCount) > timeline.length ? '（按开始时间显示前 ' + timeline.length + ' 段 / 共 ' + agg.segmentCount + ' 段）' : '')
      return h(Section, { title: '活动时间带', meta: (span ? '活跃范围 ' + span : '仅本机') },
        h('div', { className: 'dsh-h-lanes', role: 'group', 'aria-label': '活动时间带图' },
          rows.map((row) => h('div', { key: 'lane-' + row.app, className: 'dsh-h-lane-row' },
            h('div', { className: 'dsh-h-lane-label', title: row.app }, row.app),
            h('div', { className: 'dsh-h-lane-track' },
              h('span', { className: 'dsh-h-lane-grid', 'aria-hidden': 'true' }),
              nowPct !== null ? h('span', { className: 'dsh-h-lane-now', style: { left: nowPct + '%' }, title: '现在 ' + fmtClock(now), 'aria-hidden': 'true' }) : null,
              row.segs.map((s) => {
                const gi = timeline.indexOf(s)
                const left = Math.max(0, Math.min(100, ((s.start - dayStart) / dayMs) * 100))
                const right = Math.max(left, Math.min(100, ((Math.min(s.end, dayStart + dayMs) - dayStart) / dayMs) * 100))
                const width = Math.max(0.25, right - left)
                const desc = fmtClock(s.start) + '–' + fmtClock(s.end) + ' · ' + s.app + (s.title ? ' · ' + s.title : '') + ' · ' + fmtDur(s.activeMs) + (s.project && s.project !== '未归属项目' ? ' · 项目：' + s.project : '')
                return h('button', {
                  type: 'button', key: 'lane-seg-' + gi, className: 'dsh-h-lane-seg' + (activeSeg === gi ? ' is-active' : ''),
                  style: { left: left + '%', width: width + '%' }, title: desc, 'aria-label': desc,
                  onMouseEnter: () => { if (!pinned) setActiveSeg(gi) }, onMouseLeave: () => { if (!pinned) setActiveSeg(null) },
                  onFocus: () => setActiveSeg(gi), onBlur: () => { setPinned(false); setActiveSeg(null) },
                  onClick: () => { setPinned(true); setActiveSeg(gi) },
                })
              }),
            ),
          )),
          h('div', { className: 'dsh-h-lane-axis', 'aria-hidden': 'true' },
            h('span', { className: 'dsh-h-lane-axis-spacer' }),
            h('div', { className: 'dsh-h-lane-axis-track' }, ['00', '06', '12', '18', '24'].map((t) => h('span', { key: 'lane-tick-' + t }, t))),
          ),
        ),
        h('div', { className: 'dsh-h-viz-readout', 'aria-live': 'polite' }, readout),
        h('div', { className: 'dsh-h-viz-legend', 'aria-hidden': 'true' },
          h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-active' }), '活动片段（按应用分泳道）'),
          nowPct !== null ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-line' }), '现在') : null,
        ),
        h('div', { className: 'dsh-h-viz-foot' }, '每段 = 同一应用同一窗口标题的连续活跃；空白 = 无记录或空闲，不做估算；标题只在本机显示。'),
        Array.isArray(agg.topSegments) && agg.topSegments.length ? h('details', { className: 'dsh-h-subdetails' },
          h('summary', null, '查看前 ' + Math.min(12, agg.topSegments.length) + ' 段文字明细'),
          h(TimelineRows, { segments: agg.topSegments }),
        ) : null,
      )
    }

    function FocusBars(props) {
      const agg = props.agg || {}
      const blocks = Array.isArray(agg.focusBlocks) ? agg.focusBlocks : []
      if (blocks.length === 0) return h(Section, { title: '专注块 Top 5', meta: '本机' }, h('div', { className: 'dsh-h-empty dsh-h-empty--slim' }, '这一天还没有连续的专注块。'))
      const yMax = niceTimeMax(Math.max(0, ...blocks.map((b) => vizNum(b.activeMs))))
      const median = vizNum(agg.medianBlockMs)
      const medianPct = yMax > 0 ? Math.min(100, (median / yMax) * 100) : 0
      return h(Section, { title: '专注块 Top 5', meta: '共 ' + Math.round(vizNum(agg.blockCount)) + ' 块' },
        h('div', { className: 'dsh-h-focus-list', role: 'list', 'aria-label': '最长专注块排行' }, blocks.map((b, idx) => {
          const pct = yMax > 0 ? Math.min(100, vizNum(b.activeMs) / yMax * 100) : 0
          const desc = (b.period || '') + ' · ' + (b.app || '') + ' · ' + fmtDur(b.activeMs) + (vizNum(agg.activeMs) > 0 ? ' · 占当日活跃 ' + Math.round(vizNum(b.activeMs) / vizNum(agg.activeMs) * 100) + '%' : '')
          return h('div', { key: 'focus-' + idx, className: 'dsh-h-focus-row', role: 'listitem', tabIndex: 0, title: desc, 'aria-label': desc },
            h('div', { className: 'dsh-h-focus-head' },
              h('span', { className: 'dsh-h-rank-name', title: b.app || '' }, b.app || '（未知应用）'),
              h('span', { className: 'dsh-h-focus-period' }, b.period || ''),
              h('span', { className: 'dsh-h-rank-val' }, fmtDur(b.activeMs)),
            ),
            h('div', { className: 'dsh-h-focus-track', 'aria-hidden': 'true' },
              h('span', { className: 'dsh-h-focus-fill', style: { width: pct + '%' } }),
              median > 0 ? h('span', { className: 'dsh-h-focus-median', style: { left: medianPct + '%' } }) : null,
            ),
          )
        })),
        h('div', { className: 'dsh-h-viz-foot' }, '专注块 = 同一应用连续活跃（相邻采样间隔 ≤1.5×采样周期；标题变化不打断）· 平均 ' + fmtDur(agg.averageBlockMs || 0) + ' · 中位 ' + fmtDur(agg.medianBlockMs || 0) + (median > 0 ? '（虚线）' : '')),
      )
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
      const [active, setActive] = React.useState(null)
      if (!weekly || days.length === 0) {
        return h(Section, { title: '近 7 天趋势', meta: '本机 · 不含 AI' }, h('div', { className: 'dsh-h-faint' }, '最近 7 天还没有可用数据。'))
      }
      const cur = weekly.current || {}
      const deltas = weekly.delta || {}
      const hasAny = Number(cur.daysWithData) > 0
      const yMax = niceTimeMax(Math.max(0, ...days.map((d) => vizNum(d.activeMs))))
      const maxSw = Math.max(0, ...days.map((d) => vizNum(d.switches)))
      const pct = deltas.activePct
      const deltaText = pct == null ? null : (pct === 0 ? '持平' : (pct > 0 ? '▲ +' : '▼ −') + Math.abs(pct) + '%')
      const selectable = typeof props.onSelectDate === 'function'
      const describe = (d) => {
        const label = String(d.date || '').slice(5)
        const wd = weekdayChar(d.date)
        if (!d.hasData) return label + (wd ? ' 周' + wd : '') + ' · 无记录'
        return label + (wd ? ' 周' + wd : '') + ' · 活跃 ' + fmtDur(d.activeMs) + ' · 切换 ' + Math.round(vizNum(d.switches)) + ' 次 · 最长专注 ' + fmtDur(d.longestFocusMs || 0)
      }
      const summary = '近 7 天 ' + fmtDur(cur.totalActiveMs || 0) + ' · 日均 ' + fmtDur(cur.averageActiveMs || 0) + '（按 ' + Math.round(vizNum(cur.daysWithData)) + ' 天有记录）' + (deltaText ? ' · 较前 7 天 ' + deltaText : ' · 前 7 天无记录，暂不可比')
      const readout = active !== null && days[active] ? describe(days[active]) + (selectable && days[active].hasData ? ' · 点击或回车切换到这一天' : '') : summary
      return h(Section, { title: '近 7 天趋势', meta: '本机 · 不含 AI' },
        !hasAny
          ? h('div', { className: 'dsh-h-faint' }, '最近 7 天还没有可用数据。')
          : h(React.Fragment, null,
              h('div', { className: 'dsh-h-viz dsh-h-week-viz' },
                h('div', { className: 'dsh-h-viz-body' },
                  h('div', { className: 'dsh-h-viz-y', 'aria-hidden': 'true' },
                    h('span', null, fmtShort(yMax)), h('span', null, fmtShort(yMax / 2)), h('span', null, '0'),
                  ),
                  h('div', { className: 'dsh-h-viz-plot' },
                    h('div', { className: 'dsh-h-viz-grid', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
                    h('div', { className: 'dsh-h-week-cols', role: 'group', 'aria-label': '近 7 天活跃、最长专注与切换趋势图' }, days.map((d, i) => {
                      const activeH = yMax > 0 ? Math.min(100, vizNum(d.activeMs) / yMax * 100) : 0
                      const focusH = yMax > 0 ? Math.min(100, vizNum(d.longestFocusMs) / yMax * 100) : 0
                      const desc = describe(d) + (selectable && d.hasData ? ' · 点击或回车切换到这一天' : '')
                      return h('button', {
                        type: 'button', key: 'wk-' + d.date,
                        className: 'dsh-h-week-col' + (d.date === props.selectedDate ? ' is-active' : '') + (d.hasData ? '' : ' is-empty') + (active === i ? ' is-hover' : ''),
                        'aria-label': desc, 'aria-pressed': d.date === props.selectedDate ? 'true' : 'false', title: desc,
                        onMouseEnter: () => setActive(i), onMouseLeave: () => setActive(null), onFocus: () => setActive(i), onBlur: () => setActive(null),
                        onClick: () => { if (selectable && d.hasData) props.onSelectDate(d.date) },
                      },
                        h('span', { className: 'dsh-h-week-bars', 'aria-hidden': 'true' },
                          d.hasData
                            ? h('span', { className: 'dsh-h-week-bar', style: { height: activeH + '%' } },
                                h('span', { className: 'dsh-h-week-focus', style: { height: activeH > 0 ? Math.min(100, focusH / activeH * 100) + '%' : '0%' } }),
                              )
                            : h('span', { className: 'dsh-h-week-empty' }),
                        ),
                        maxSw > 0 ? h('span', { className: 'dsh-h-week-switch-track', 'aria-hidden': 'true' },
                          h('i', { style: { bottom: Math.round(vizNum(d.switches) / maxSw * 10) + 'px', opacity: d.hasData && vizNum(d.switches) > 0 ? 1 : 0 } }),
                        ) : null,
                        h('span', { className: 'dsh-h-week-day' + (d.date === props.selectedDate ? ' is-active' : ''), 'aria-hidden': 'true' },
                          weekdayChar(d.date) ? '周' + weekdayChar(d.date) : '', h('br'), String(d.date || '').slice(5),
                        ),
                      )
                    })),
                  ),
                ),
                h('div', { className: 'dsh-h-viz-readout', 'aria-live': 'polite' }, readout),
                h('div', { className: 'dsh-h-viz-legend', 'aria-hidden': 'true' },
                  h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-tint' }), '活跃总时长'),
                  h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-swatch is-focus' }), '最长专注块'),
                  maxSw > 0 ? h('span', { className: 'dsh-h-leg' }, h('i', { className: 'dsh-h-leg-dot' }), '切换') : null,
                ),
              ),
              h('div', { className: 'dsh-h-trend-summary' },
                h('span', { className: 'dsh-h-trend-total' }, '近 7 天 ' + fmtDur(cur.totalActiveMs || 0)),
                h('span', { style: { color: 'var(--dsh-h-secondary)' } }, '日均 ' + fmtDur(cur.averageActiveMs || 0)),
                deltaText ? h('span', { style: { color: 'var(--dsh-h-secondary)' } }, '较前 7 天 ' + deltaText) : h('span', { style: { color: 'var(--dsh-h-secondary)' } }, '前 7 天无记录，暂不可比'),
              ),
              weekly.busiestDay ? h('div', { className: 'dsh-h-viz-foot' }, '最活跃：' + String(weekly.busiestDay.date).slice(5) + ' · ' + fmtDur(weekly.busiestDay.activeMs) + ' · ' + (weekly.busiestDay.switches || 0) + ' 次切换') : null,
              h('div', { className: 'dsh-h-viz-foot' }, '浅柱 = 活跃总时长，深柱 = 其中最长专注块，点 = 切换次数；点击柱子可切换日期；基于每日聚合快照（raw 轮转后仍保留），只在本机统计。'),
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
      const [summaryOpen, setSummaryOpen] = useState(false)
      const [showAllSuggestions, setShowAllSuggestions] = useState(false)
      useEffect(() => { setSummaryOpen(false); setShowAllSuggestions(false) }, [data.date])
      const summaryText = String(rep.summary || '')
      const longSummary = summaryText.length > 140
      const shownSuggestions = showAllSuggestions ? suggestions : suggestions.slice(0, 2)
      return h('div', { className: 'dsh-h-wrap', style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        h('div', null,
          h('div', { className: 'dsh-h-summary' + (longSummary && !summaryOpen ? ' is-clamped' : '') }, summaryText),
          longSummary ? h('div', { className: 'dsh-h-actions', style: { marginTop: 4 } },
            h(Button, { variant: 'quiet', onClick: () => setSummaryOpen((v) => !v) }, summaryOpen ? '收起摘要' : '展开全文'),
          ) : null,
        ),
        shownSuggestions.map((s, i) => h('div', { key: 'sug-' + i, className: 'dsh-h-sug' },
          h('div', { className: 'dsh-h-sug-head' },
            h('span', { className: 'dsh-h-sug-index' }, String(i + 1)),
            h('span', { className: 'dsh-h-sug-title' }, s.title || ''),
          ),
          h('div', { className: 'dsh-h-sug-detail' }, s.detail || ''),
          s.evidence ? h('div', { className: 'dsh-h-evidence' }, '证据：' + s.evidence) : null,
        )),
        suggestions.length > 2 ? h('div', { className: 'dsh-h-actions' },
          h(Button, { variant: 'quiet', onClick: () => setShowAllSuggestions((v) => !v) }, showAllSuggestions ? '收起建议（只看前 2 条）' : '展开全部 ' + suggestions.length + ' 条建议'),
        ) : null,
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
          props.previewError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '预览失败：' + props.previewError,
        h('div', { className: 'dsh-h-actions dsh-h-actions--tight', style: { marginTop: 6 } },
          h(Button, { onClick: props.onReload, variant: 'quiet', disabled: props.previewLoading }, props.previewLoading ? '读取中…' : '重试读取预览'),
        )) : null,
          preview ? h('div', null,
            h('div', { className: 'dsh-h-faint' }, '日期 ' + preview.date + ' · 完整提示词共 ' + preview.chars + ' 字符（与「立即分析」使用同一个构建函数，预览不会调用模型）'),
            (() => {
              const p = preview.payload || {}
              const chips = []
              if (p.privacy) {
                chips.push('标题：' + (p.privacy.titleMode === 'none' ? '不发送' : '脱敏'))
                chips.push('未分类：' + (p.privacy.excludedUncategorized ? '不进 AI' : '按规则进入'))
                if (Number(p.privacy.withheldMinutes) > 0) chips.push('隐私扣除 ' + p.privacy.withheldMinutes + ' 分钟')
              }
              if (p.coverage) chips.push('导出/活跃 ' + (p.coverage.exportedMinutes ?? '—') + '/' + (p.coverage.activeMinutes ?? '—') + ' 分钟')
              if (Array.isArray(p.apps)) chips.push('应用 ' + p.apps.length + ' 项')
              if (Array.isArray(p.categories)) chips.push('分类 ' + p.categories.length + ' 项')
              if (Array.isArray(p.projects)) chips.push('项目 ' + p.projects.length + ' 项')
              if (Array.isArray(p.topActivitySegments)) chips.push('片段 ' + p.topActivitySegments.length + ' 段')
              if (Array.isArray(p.experiments)) chips.push('实验反馈 ' + p.experiments.length + ' 条')
              return h('div', { className: 'dsh-h-chips' }, chips.map((c, i) => h('span', { key: 'pchip-' + i, className: 'dsh-h-chip' }, c)))
            })(),
            h('div', { className: 'dsh-h-actions dsh-h-actions--tight', style: { marginTop: 6 } },
              h(Button, { onClick: props.onReload, variant: 'quiet' }, '重新读取预览'),
            ),
            h('details', { className: 'dsh-h-subdetails' },
              h('summary', null, '查看将发送的聚合 JSON'),
              h('pre', { className: 'dsh-h-code' }, JSON.stringify(preview.payload, null, 2)),
            ),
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

    function BaselineCompareChart(props) {
      const [data, setData] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [error, setError] = React.useState('')
      const [retry, setRetry] = React.useState(0)
      useEffect(() => {
        let alive = true
        setLoading(true); setError('')
        request('/preview?date=' + encodeURIComponent(props.date))
          .then((res) => { if (alive) setData(res) })
          .catch((e) => { if (alive) { setError(String((e && e.message) || e)); setData(null) } })
          .finally(() => { if (alive) setLoading(false) })
        return () => { alive = false }
      }, [props.date, retry])
      const p = data && data.payload ? data.payload : null
      const b = p && p.baseline ? p.baseline : null
      if (loading && !p) return h(Section, { title: '与 AI 基线对比', meta: 'AI 可见口径 · 不调用模型' }, h('div', { className: 'dsh-h-faint' }, '读取 AI 可见基线…'))
      if (error && !p) return h(Section, { title: '与 AI 基线对比', meta: 'AI 可见口径 · 不调用模型' },
        h('div', { className: 'dsh-h-banner', 'data-tone': 'error' }, '基线暂不可用：' + error),
        h('div', { className: 'dsh-h-actions' }, h(Button, { variant: 'quiet', onClick: () => setRetry((k) => k + 1) }, '重试读取基线')),
      )
      if (!b || !(Number(b.daysWithData) > 0)) return h(Section, { title: '与 AI 基线对比', meta: 'AI 可见口径 · 不调用模型' }, h('div', { className: 'dsh-h-faint' }, '过去 7 天还没有 AI 可见的基线数据。'))
      const fmtMin = (v) => (v === null || v === undefined ? '—' : fmtDur(Number(v) * 60000))
      const fmtNum = (v) => (v === null || v === undefined ? '—' : Math.round(Number(v)) + ' 次')
      const metrics = [
        { key: 'activeMinutes', label: '活跃时长', fmt: fmtMin },
        { key: 'appSwitchCount', label: '应用切换', fmt: fmtNum },
        { key: 'averageFocusBlockMinutes', label: '平均专注块', fmt: fmtMin },
      ]
      const daily = Array.isArray(b.dailyActiveMinutes) ? b.dailyActiveMinutes : []
      const dailyMax = Math.max(1, ...daily.map((d) => vizNum(d.activeMinutes)))
      return h(Section, { title: '与 AI 基线对比', meta: 'AI 可见口径 · 不调用模型' },
        h('div', { className: 'dsh-h-viz-foot' }, '今日 AI 可见活跃 ' + fmtMin(p.activeMinutes) + ' · 基线基于 ' + b.daysWithData + ' 天（前 7 个日历日，不含所选日）· 与概览的本机全量口径不同'),
        h('div', { className: 'dsh-h-base-list' }, metrics.map((m) => {
          const cur = Number(p[m.key]) || 0
          const y = b.yesterday ? Number(b.yesterday[m.key]) : null
          const a = b.avg7d ? Number(b.avg7d[m.key]) : null
          const max = Math.max(1, cur, y || 0, a || 0)
          const rows = [['今天', cur, 'is-today'], ['昨日', y, 'is-yesterday'], ['7 日均', a, 'is-avg']]
          return h('div', { key: 'base-' + m.key, className: 'dsh-h-base-metric' },
            h('div', { className: 'dsh-h-base-title' }, m.label, h('span', { className: 'dsh-h-base-today' }, '今天 ' + m.fmt(cur))),
            h('div', { className: 'dsh-h-base-bars' }, rows.map(([label, val, cls]) => h('div', { key: label, className: 'dsh-h-base-bar-row' },
              h('span', { className: 'dsh-h-base-bar-label' }, label),
              h('div', { className: 'dsh-h-base-track' }, val === null ? null : h('span', { className: 'dsh-h-base-fill ' + cls, style: { width: (Number(val) / max * 100) + '%', minWidth: Number(val) > 0 ? '2px' : undefined } })),
              h('span', { className: 'dsh-h-base-val' }, val === null ? '无数据' : m.fmt(val)),
            ))),
          )
        })),
        daily.length > 0 ? h('div', { className: 'dsh-h-base-daily' },
          h('div', { className: 'dsh-h-faint' }, '前 7 天每日 AI 可见活跃（分钟）'),
          h('div', { className: 'dsh-h-base-daily-cols' }, daily.map((d, i) => h('div', { key: 'bd-' + i, className: 'dsh-h-base-daily-col', title: d.date + ' · ' + fmtMin(d.activeMinutes) },
            h('div', { className: 'dsh-h-base-daily-track' }, h('span', { style: { height: Math.max(2, Math.round(vizNum(d.activeMinutes) / dailyMax * 100)) + '%' } })),
            h('span', { className: 'dsh-h-base-daily-day' }, String(d.date || '').slice(5)),
          ))),
        ) : null,
        h('div', { className: 'dsh-h-viz-foot' }, '本图只读 AI 可见数字（私有分类与按设置排除的未分类不进此图），不是本机全量；基线 = 前 7 个日历日中 AI 可见且有数据的天，昨日/7 日均值各条独立显示。'),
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

    function ExperimentDots(props) {
      const exp = props.experiments || {}
      const tried = Math.max(0, Number(exp.tried) || 0)
      const skipped = Math.max(0, Number(exp.skipped) || 0)
      const due = Math.max(0, Number(props.dueCount) || 0)
      const items = Array.isArray(exp.items) ? exp.items : []
      if (tried + skipped === 0 && due === 0) return null
      const label = '已反馈 ' + (tried + skipped) + ' 次：试了 ' + tried + ' 次，没试 ' + skipped + ' 次' + (due > 0 ? '，待反馈 ' + due + ' 条' : '')
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-exp-head' },
          h('span', { style: { fontWeight: 600 } }, '小实验反馈'),
          h('span', { className: 'dsh-h-faint' }, '● 试了 ' + tried + ' · ○ 没试 ' + skipped + (due > 0 ? ' · 待反馈 ' + due : '')),
        ),
        h('div', { className: 'dsh-h-exp-dots', role: 'img', 'aria-label': label },
          items.map((it, i) => h('span', {
            key: 'exp-dot-' + (it.id || i), tabIndex: 0, className: 'dsh-h-exp-dot', 'data-result': it.result,
            title: it.date + ' · ' + (it.result === 'tried' ? '试了' : '没试') + '：' + it.text,
            'aria-label': it.date + ' ' + (it.result === 'tried' ? '试了' : '没试') + '：' + it.text,
          })),
          (tried + skipped) > items.length ? h('span', { className: 'dsh-h-faint' }, '点阵仅画出最近 ' + items.length + ' 条') : null,
        ),
        items.length > 0 ? h('div', { className: 'dsh-h-exp-list' }, items.slice(0, 5).map((it, i) => h('div', { key: 'exp-line-' + i, className: 'dsh-h-wrap', style: { fontSize: 12, lineHeight: 1.55 } },
          '· ' + String(it.date || '').slice(5) + ' · ' + (it.result === 'tried' ? '试了' : '没试') + '：' + it.text))) : null,
        h('div', { className: 'dsh-h-viz-foot' }, '已反馈按当前窗口统计（试了/没试各计一次）；待反馈来自概览的到期小实验；点阵只画最近条目。'),
      )
    }

    function SelfReviewChart(props) {
      const all = Array.isArray(props.reviews) ? props.reviews : []
      const rated = all.filter((r) => r && (r.energy != null || r.satisfaction != null))
      if (rated.length === 0) return null
      const weeks = rated.slice(-8)
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-exp-head' },
          h('span', { style: { fontWeight: 600 } }, '每周自评走势（自述 · 主观）'),
          h('span', { className: 'dsh-h-faint' }, '● 精力  ◆ 满意度'),
        ),
        h('div', { className: 'dsh-h-selfchart', role: 'img', 'aria-label': '每周精力与满意度自评 1 到 5 分' }, weeks.map((r) => h('div', {
          key: 'self-' + r.weekStart, className: 'dsh-h-self-col', tabIndex: 0,
          title: '周起 ' + r.weekStart + ' · 精力 ' + (r.energy != null ? r.energy + '/5' : '未评分') + ' · 满意度 ' + (r.satisfaction != null ? r.satisfaction + '/5' : '未评分'),
          'aria-label': '周起 ' + r.weekStart + '：精力 ' + (r.energy != null ? r.energy + ' 分' : '未评分') + '，满意度 ' + (r.satisfaction != null ? r.satisfaction + ' 分' : '未评分'),
        },
          h('div', { className: 'dsh-h-self-bars' },
            r.energy != null ? h('span', { className: 'dsh-h-self-bar is-energy', style: { height: (Math.max(0, Math.min(5, Number(r.energy))) / 5 * 100) + '%' } }) : null,
            r.satisfaction != null ? h('span', { className: 'dsh-h-self-bar is-sat', style: { height: (Math.max(0, Math.min(5, Number(r.satisfaction))) / 5 * 100) + '%' } }) : null,
          ),
          h('span', { className: 'dsh-h-self-week' }, String(r.weekStart || '').slice(5)),
          h('span', { className: 'dsh-h-self-nums' }, (r.energy != null ? r.energy : '—') + ' / ' + (r.satisfaction != null ? r.satisfaction : '—')),
        ))),
        h('div', { className: 'dsh-h-viz-foot' }, '1–5 主观自评，按周一起始周；空白表示未评分；只用于与客观数据对照，不代表行为事实或心理诊断。'),
      )
    }

    function WeekHeatmap(props) {
      const portrait = props.portrait
      const matrix = portrait && portrait.rhythm && Array.isArray(portrait.rhythm.hourByWeekday) ? portrait.rhythm.hourByWeekday : null
      const hourlyDays = vizNum(portrait && portrait.rhythm && portrait.rhythm.hourlyDays)
      if (!matrix || hourlyDays < 2) return null
      const flat = matrix.flatMap((row) => (Array.isArray(row) ? row : []))
      const max = Math.max(1, ...flat.map((v) => vizNum(v)))
      const days = ['一', '二', '三', '四', '五', '六', '日']
      const level = (v) => { const n = vizNum(v); if (n <= 0) return 0; return Math.min(4, Math.max(1, Math.ceil((n / max) * 4))) }
      const desc = '星期 × 小时活跃热力格，来自 ' + hourlyDays + ' 天小时明细；共 ' + flat.filter((v) => vizNum(v) > 0).length + ' 个有活动的格子'
      return h('div', { className: 'dsh-h-empty' },
        h('div', { className: 'dsh-h-exp-head' },
          h('span', { style: { fontWeight: 600 } }, '星期 × 小时热力格'),
          h('span', { className: 'dsh-h-faint' }, '来自 ' + hourlyDays + ' 天小时明细 · 行一至日、列 00–23'),
        ),
        h('div', { className: 'dsh-h-heat', role: 'img', 'aria-label': desc }, matrix.map((row, ri) => h('div', { key: 'heat-row-' + ri, className: 'dsh-h-heat-row' },
          h('span', { className: 'dsh-h-heat-day' }, days[ri]),
          h('div', { className: 'dsh-h-heat-cells' }, Array.from({ length: 24 }, (_, hh) => {
            const v = Array.isArray(row) ? row[hh] : 0
            return h('span', {
              key: 'heat-cell-' + ri + '-' + hh, className: 'dsh-h-heat-cell lvl-' + level(v),
              title: '周' + days[ri] + ' ' + String(hh).padStart(2, '0') + ':00–' + String(hh + 1).padStart(2, '0') + ':00 · 累计活跃 ' + fmtDur(v),
            })
          })),
        ))),
        h('div', { className: 'dsh-h-heat-axis', 'aria-hidden': 'true' }, h('span', { className: 'dsh-h-heat-day' }), h('div', { className: 'dsh-h-heat-ticks' }, ['00', '06', '12', '18', '23'].map((t) => h('span', { key: 'ht-' + t }, t)))),
        h('div', { className: 'dsh-h-viz-foot' }, '颜色越深表示该星期该小时累计活跃越长（按本窗口最大格归一化，单色相 5 档）；仅本地小时明细，来自 ' + hourlyDays + ' 天。'),
      )
    }

    function CalibrationCard(props) {
      const portrait = props.portrait
      const date = props.date
      const [goalText, setGoalText] = useState('')
      const [confirmDeleteId, setConfirmDeleteId] = useState('')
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
        setConfirmDeleteId('')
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
          : goals.map((g) => h('div', { key: g.id, className: 'dsh-h-goal-row' },
              h('span', { className: 'dsh-h-goal-text' + (g.status === 'done' ? ' is-done' : '') }, (g.status === 'done' ? '✓ ' : '○ ') + g.text),
              confirmDeleteId === g.id
                ? h(React.Fragment, null,
                    h('span', { className: 'dsh-h-goal-confirm' }, '删除？'),
                    h(Button, { variant: 'quiet', onClick: () => removeGoal(g), disabled: Boolean(busy) }, '确认'),
                    h(Button, { variant: 'quiet', onClick: () => setConfirmDeleteId(''), disabled: Boolean(busy) }, '取消'),
                  )
                : h(React.Fragment, null,
                    h(Button, { variant: 'quiet', onClick: () => toggleGoal(g), disabled: Boolean(busy) }, g.status === 'done' ? '恢复' : '完成'),
                    h(Button, { variant: 'quiet', onClick: () => setConfirmDeleteId(g.id), disabled: Boolean(busy) }, '删除'),
                  ),
            ))),
        h('div', { className: 'dsh-h-actions' },
          h('input', { className: 'dsh-h-input', style: { flex: '1 1 160px', minWidth: 0 }, placeholder: '加一个目标（最多 10 条，200 字）', 'aria-label': '新目标', maxLength: 200, value: goalText, onChange: (e) => setGoalText(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addGoal() } } }),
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
      const [distTab, setDistTab] = useState('category')
      const [portrait, setPortrait] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [narrativeBusy, setNarrativeBusy] = useState(false)
      const [narrativeError, setNarrativeError] = useState('')
      const [refreshKey, setRefreshKey] = useState(0)
      useEffect(() => {
        let alive = true
        setBusy(true); setError('')
        // Keep the same (date, mode) portrait while refreshing after a goal/self-review action so
        // CalibrationCard stays mounted and unsaved input in other fields is not discarded.
        setPortrait((prev) => (prev && prev.window === mode && prev.endDate === data.date ? prev : null))
        request('/portrait?end=' + encodeURIComponent(data.date) + '&window=' + encodeURIComponent(mode))
          .then((res) => { if (alive) setPortrait(res) })
          .catch((e) => { if (alive) setError(String((e && e.message) || e)) })
          .finally(() => { if (alive) setBusy(false) })
        return () => { alive = false }
      }, [data.date, mode, refreshKey, props.settingsRev])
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
        busy && !portrait ? h('div', { className: 'dsh-h-empty dsh-h-skeleton', 'aria-busy': 'true', 'aria-label': '正在汇总画像' },
          h('div', { className: 'dsh-h-skel-line w60' }), h('div', { className: 'dsh-h-skel-block' }), h('div', { className: 'dsh-h-skel-block short' }),
        ) : null,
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
          portrait.coverage.daysWithData > 0 ? h('div', { className: 'dsh-h-empty' },
            h(RhythmChart, {
              mode: 'window', hours: portrait.rhythm.hourlyActiveMs, hourlyDays: portrait.rhythm.hourlyDays,
              daysWithData: portrait.coverage.daysWithData, lateNightDays: portrait.rhythm.lateNightDays,
              title: (portrait.windowLabel || '窗口') + '节律 · 24 小时',
              meta: portrait.rhythm.peakHours && portrait.rhythm.peakHours.length ? '峰值 ' + portrait.rhythm.peakHours.map((p) => p.label).join('、') : '暂无峰值',
              footnote: portrait.rhythm.firstActiveHour !== null ? '活跃跨度 ' + String(portrait.rhythm.firstActiveHour).padStart(2, '0') + ':00–' + String(portrait.rhythm.lastActiveHour).padStart(2, '0') + ':59 · 小时合计 ' + fmtDur(portrait.totals.activeMs) : null,
            }),
          ) : null,
          h(WeekHeatmap, { portrait }),
          (portrait.coverage.daysWithData > 0 && ((portrait.categories && portrait.categories.length) || (portrait.apps && portrait.apps.length) || (portrait.projects && portrait.projects.length))) ? h('div', { className: 'dsh-h-empty' },
            h('div', { className: 'dsh-h-segmented', role: 'tablist', 'aria-label': '画像结构维度' },
              [['category', '分类'], ['app', '应用'], ['project', '项目']].map(([key, label]) => h('button', {
                key: 'pdist-' + key, type: 'button', role: 'tab', 'aria-selected': distTab === key ? 'true' : 'false',
                className: 'dsh-h-seg-btn' + (distTab === key ? ' is-active' : ''), onClick: () => setDistTab(key),
              }, label))),
            (() => {
              const items = distTab === 'app' ? (portrait.apps || []) : distTab === 'project' ? (portrait.projects || []) : (portrait.categories || [])
              const total = items.reduce((s, it) => s + vizNum(it && it.activeMs), 0)
              return h(RankBars, { kind: distTab, items, totalMs: total, emptyText: '暂无明细', ariaLabel: '画像结构排行' })
            })(),
            h('div', { className: 'dsh-h-viz-foot' }, '近 ' + (portrait.windowDays || 0) + ' 天快照已列条目的合计为分母（非全部活跃）；私有分类不进 AI；未归属项目可在设置「项目规则」补充。'),
          ) : null,
          h(ExperimentDots, { experiments: portrait.experiments, dueCount: (data.experiments && Array.isArray(data.experiments.due) ? data.experiments.due.length : 0) }),
          h(CalibrationCard, { date: data.date, portrait, onRefresh: () => setRefreshKey((k) => k + 1) }),
          h(SelfReviewChart, { reviews: portrait.selfReviews || [] }),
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

    function SettingsGroup(props) {
      const [open, setOpen] = useState(props.defaultOpen === true)
      return h('div', { className: 'dsh-h-settings-group' + (open ? ' is-open' : '') },
        h('button', {
          type: 'button', className: 'dsh-h-settings-group-head', 'aria-expanded': open ? 'true' : 'false',
          onClick: () => setOpen((v) => !v),
        },
          h('span', { className: 'dsh-h-settings-group-title' }, props.title),
          h('span', { className: 'dsh-h-settings-group-summary' }, props.summary || ''),
          h('span', { className: 'dsh-h-settings-chevron', 'aria-hidden': 'true' }, open ? '▾' : '▸'),
        ),
        open ? h('div', { className: 'dsh-h-settings-group-body' }, props.children) : null,
      )
    }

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
      const countJson = (text) => { try { const arr = JSON.parse(String(text || '[]')); return Array.isArray(arr) ? arr.length + ' 条' : '无效 JSON' } catch (e) { return 'JSON 有误' } }
      const groupSummaries = {
        collection: (draft ? (draft.enabled ? (pauseNow ? '临时暂停至 ' + fmtDateTime(pauseUntilValue) : '采集中') : '采集已暂停') : '读取中') + (draft ? ' · 自动日报 ' + (draft.autoAnalyze ? draft.analysisTime : '关') : ''),
        ai: draft ? '标题：' + (draft.aiTitleMode === 'none' ? '不发送' : '脱敏') + ' · 未分类不进：' + (draft.aiExcludeUncategorized ? '开' : '关') + ' · 助手：' + (draft.agentToolsEnabled ? '开' : '关') : '',
        reminders: draft ? '夜间 ' + (draft.nightReminderEnabled ? '开' : '关') + ' · 连续使用 ' + (draft.workBreakReminderEnabled ? '开' : '关') + ' · ' + (mutedNow ? '静音中' : '未静音') : '',
        rules: draft ? '分类 ' + countJson(draft.categoriesText) + ' · 项目 ' + countJson(draft.projectRulesText) : '',
        data: '原始 ' + (storage.rawFiles || 0) + ' 个文件 · ' + fmtBytes(storage.rawBytes) + ' · 快照 ' + (storage.snapshotDays || 0) + ' 天',
      }
      return h('details', { className: 'dsh-h-details', open: true },
        h('summary', null, '采集与隐私设置'),
        draft ? h('div', { className: 'dsh-h-settings' },
          h(SettingsGroup, { title: '采集与通知', summary: groupSummaries.collection, defaultOpen: true },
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

          h(SettingsGroup, { title: 'AI 与隐私', summary: groupSummaries.ai, defaultOpen: false },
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

          h(SettingsGroup, { title: '提醒与休息', summary: groupSummaries.reminders, defaultOpen: false },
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

          h(SettingsGroup, { title: '规则', summary: groupSummaries.rules, defaultOpen: false },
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

          h(SettingsGroup, { title: '数据管理', summary: groupSummaries.data, defaultOpen: false },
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
                ? h(Button, { variant: 'danger', onClick: () => { props.onClearRaw('today'); setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, props.clearBusy === 'today' ? '清理中…' : '再点一次确认删除今日原始记录')
                : h(Button, { variant: 'quiet', onClick: () => setConfirmClear('today'), disabled: Boolean(props.clearBusy) }, '删除今日原始记录'),
              confirmClear === 'all'
                ? h(Button, { variant: 'danger', onClick: () => { props.onClearRaw('all'); setConfirmClear('') }, disabled: Boolean(props.clearBusy) }, props.clearBusy === 'all' ? '清理中…' : '再点一次确认删除全部原始记录')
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
          props.notice ? h('div', { className: 'dsh-h-save-feedback is-ok', role: 'status' }, props.notice) : null,
          props.actionError ? h('div', { className: 'dsh-h-save-feedback is-error', role: 'alert' }, props.actionError) : null,

          h('div', { className: 'dsh-h-foot', style: { paddingTop: 12 } },
            '所有原始记录只保存在这台电脑。不截屏、不记录按键、不读取剪贴板；生成日报时按上方「发给 AI 的标题档位」把聚合统计（以及脱敏标题或仅统计）交给 DSH 的模型服务；私有分类与勾选排除的未分类活动在送入 AI 前整体剔除。',
            data.dataDir ? h('div', { className: 'dsh-h-foot-path', style: { marginTop: 3 } }, '数据目录：' + data.dataDir) : null,
          ),
        ) : h('div', { className: 'dsh-h-faint' }, '读取中…'),
      )
    }

    /* ---------------- panel ---------------- */

    function Panel() {
      const [view, setView] = useState('overview')
      const [selectedDate, setSelectedDate] = useState(null)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [actionError, setActionError] = useState('')
      const [notice, setNotice] = useState('')
      const [analyzing, setAnalyzing] = useState(false)
      const [saving, setSaving] = useState(false)
      const [settingsRev, setSettingsRev] = useState(0)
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
      const loadSeqRef = useRef(0)
      const rootRef = useRef(null)
      dateRef.current = selectedDate

      const load = useCallback(async (date, keepDate) => {
        const seq = ++loadSeqRef.current
        try {
          const res = await getOverview(date || undefined)
          if (seq !== loadSeqRef.current) return // a newer request already took over; drop stale response
          setData(res)
          setLoadError('')
          if (!keepDate) setSelectedDate(res.date)
          loadedOnceRef.current = true
        } catch (e) {
          if (seq !== loadSeqRef.current) return
          setLoadError(String((e && e.message) || e))
        } finally {
          if (seq === loadSeqRef.current) setLoading(false)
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

      useEffect(() => {
        if (!notice) return undefined
        const t = setTimeout(() => setNotice(''), 5000)
        return () => clearTimeout(t)
      }, [notice])

      const flash = useCallback((msg) => {
        setNotice(msg)
        setActionError('')
      }, [])

      function switchView(next) {
        setView(next)
        if (rootRef.current) { try { rootRef.current.scrollTop = 0 } catch (ignore) { /* ignore */ } }
      }

      async function handleAnalyze() {
        if (!data || analyzing) return
        const target = data.date
        setAnalyzing(true); setActionError(''); setNotice('')
        try {
          await postJson('/analyze', { date: target, force: true })
          flash('日报已生成')
          if (dateRef.current === null || dateRef.current === target) await load(target, true)
        } catch (e) {
          setActionError(String((e && e.message) || e))
          if (dateRef.current === null || dateRef.current === target) await load(target, true)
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
          setSettingsRev((k) => k + 1)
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

      const dueCount = data.experiments && Array.isArray(data.experiments.due) ? data.experiments.due.length : 0
      const tabs = [
        { key: 'overview', label: '概览', badge: dueCount > 0 ? String(dueCount) : '' },
        { key: 'ai', label: 'AI 日报', badge: analyzing ? '…' : (liveError ? '!' : '') },
        { key: 'portrait', label: '画像', badge: '' },
        { key: 'settings', label: '设置', badge: settingsDirty ? '•' : '' },
      ]
      return h('div', { className: ROOT_CLASS, ref: rootRef },
        styleTag,
        h('div', { className: 'dsh-h-head-wrap' },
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
          loadError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', role: 'alert', style: { marginTop: 10 } }, '刷新失败：' + loadError) : null,
          actionError ? h('div', { className: 'dsh-h-banner', 'data-tone': 'error', role: 'alert', style: { marginTop: 10 } }, actionError) : null,
          notice ? h('div', { className: 'dsh-h-banner', role: 'status', 'aria-live': 'polite', style: { marginTop: 10 } }, notice) : null,
          h('div', { className: 'dsh-h-tabs', role: 'group', 'aria-label': '电脑习惯视图切换' }, tabs.map((t) => h('button', {
            key: 'tab-' + t.key, type: 'button', className: 'dsh-h-tab' + (view === t.key ? ' is-active' : ''),
            'aria-pressed': view === t.key ? 'true' : 'false', onClick: () => switchView(t.key),
          }, h('span', null, t.label), t.badge ? h('span', { className: 'dsh-h-tab-badge' }, t.badge) : null))),
        ),

        h('div', { className: 'dsh-h-view', 'data-view': 'overview', style: { display: view === 'overview' ? 'flex' : 'none' } },
          h(StatGrid, { agg }),
          h('div', { className: 'dsh-h-card' },
            h(RhythmChart, {
              mode: 'day', hours: agg.hourly || [],
              nowHour: data.date === data.today && data.now ? new Date(data.now).getHours() : null,
              title: '今日节律 · 24 小时', ariaLabel: '今日节律图：每小时活跃、空闲与切换',
              footnote: '柱高 = 记录到的活跃 + 空闲时长（空白 = 无记录，不估算）；夜间列有浅底色；悬停/聚焦/点按柱子查看每小时明细。',
            }),
          ),
          h(WeeklyTrend, {
            weekly: data.weekly, selectedDate: data.date,
            onSelectDate: (d) => { setNotice(''); setActionError(''); setSelectedDate(d) },
          }),
          h(ExperimentCard, {
            experiments: data.experiments, today: data.today,
            onResolve: handleResolveExperiment, busy: experimentBusy,
          }),
          h(DistributionCard, { agg }),
          h(ActivityLanesChart, { agg, date: data.date, today: data.today, now: data.now }),
          h(FocusBars, { agg }),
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
        ),

        h('div', { className: 'dsh-h-view', 'data-view': 'ai', style: { display: view === 'ai' ? 'flex' : 'none' } },
          h(ReportSection, {
            data, settings, reportData, analyzing, hasEnough, liveError,
            onAnalyze: handleAnalyze, detailsOpen,
            onToggleDetails: (e) => setDetailsOpen(Boolean(e.currentTarget && e.currentTarget.open)),
            onCopy: handleCopy, copied, experiments: data.experiments,
            onAdoptExperiment: handleAdoptExperiment, experimentBusy,
            preview, previewLoading, previewError, onOpenPreview: loadPreview, onReloadPreview: loadPreview,
          }),
          h(BaselineCompareChart, { date: data.date }),
          diag.modelTarget === null && !reportData ? h('div', { className: 'dsh-h-viz-foot' }, '提示：生成日报需要先在 DSH 里选择可用的模型。') : null,
        ),

        h('div', { className: 'dsh-h-view', 'data-view': 'portrait', style: { display: view === 'portrait' ? 'flex' : 'none' } },
          h(PortraitSection, { data, settingsRev }),
        ),

        h('div', { className: 'dsh-h-view', 'data-view': 'settings', style: { display: view === 'settings' ? 'flex' : 'none' } },
          h(SettingsSection, {
            data, settings, draft, diag, saving, settingsDirty, applyDraft, reminderTesting,
            onTestReminder: handleTestReminder, onMuteReminders: handleMuteReminders,
            onPauseCollection: handlePauseCollection, onExport: handleExport, exportBusy,
            onClearRaw: handleClearRaw, clearBusy, onSave: handleSaveSettings,
            onRevert: (s) => setDraft(pickDraft(s)),
            onClearMessages: () => { setActionError(''); setNotice('') },
            notice, actionError,
          }),
          h('div', { className: 'dsh-h-foot' },
            h('div', null, collectorDetail(data)),
            data.collector && data.collector.sync && data.collector.sync.ok === false
              ? h('div', { style: { color: 'var(--dsh-h-error)', marginTop: 2 } }, '采集器同步失败：' + (data.collector.sync.error || ''))
              : null,
          ),
        ),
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

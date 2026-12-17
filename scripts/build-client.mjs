/**
 * Assemble the single-file Client half (client.js) from src/client/parts and
 * src/client/views.
 *
 * The DSH web bundle has no per-module loader for plugin files: a Client half is
 * one `window.__ModuleLoader__.load({ id, factory })` call. To let several
 * people write views in parallel we keep the sources split and concatenate them
 * into that single factory here. Every source file is plain script code inside
 * the factory closure — no import/export, no top-level side effects.
 *
 * Usage:
 *   node scripts/build-client.mjs                    # build + `node --check` (fail-fast on bad views)
 *   node scripts/build-client.mjs --no-check         # skip syntax check (not recommended)
 *   node scripts/build-client.mjs --allow-missing-views  # partial authoring build only
 */
import { readFile, writeFile, stat, rename, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SRC = resolve(ROOT, 'src/client');
const OUT = resolve(ROOT, 'client.js');

const PARTS = [
  'parts/10-shared.js',
  'parts/12-real-data.js',
  'parts/20-api.js',
  'parts/25-real-practice.js',
  'parts/30-hooks.js',
  'parts/40-ui.js',
  'parts/45-speech.js',
  'parts/47-output.js',
  'parts/50-app.js',
];

const VIEWS = [
  'views/00-dashboard.js',
  'views/15-stats.js',
  'views/10-vocabulary.js',
  'views/20-listening.js',
  'views/30-reading.js',
  'views/40-writing.js',
  'views/50-translation.js',
  'views/60-speaking.js',
  'views/65-shadowing.js',
  'views/80-settings.js',
];

/** `views/*.js` file → global component function it must define. */
const VIEW_COMPONENTS = {
  'views/00-dashboard.js': 'DashboardView',
  'views/15-stats.js': 'StatsView',
  'views/10-vocabulary.js': 'VocabularyView',
  'views/20-listening.js': 'ListeningView',
  'views/30-reading.js': 'ReadingView',
  'views/40-writing.js': 'WritingView',
  'views/50-translation.js': 'TranslationView',
  'views/60-speaking.js': 'SpeakingView',
  'views/65-shadowing.js': 'ShadowingView',
  'views/80-settings.js': 'SettingsView',
};

const FOOTER = `
    // --- registration ------------------------------------------------------
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const disposers = [];
        try {
          setActiveLocale(currentLocaleId(ctx.locale));
        } catch (error) {
          console.warn('[dsh-english-coach] locale snapshot unavailable', error);
        }
        for (const [localeId, dictionary] of Object.entries(MESSAGES)) {
          try {
            disposers.push(ctx.locale.register(NS, localeId, dictionary));
          } catch (error) {
            console.warn(\`[dsh-english-coach] locale dictionary "\${localeId}" not registered\`, error);
          }
        }
        const t = ctx.locale.bind(NS);

        try {
          disposers.push(ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: PANEL_ORDER,
            label: () => t('panel'),
          }, PanelGlyph)));
        } catch (error) {
          console.warn('[dsh-english-coach] sidebar registration failed', error);
        }

        try {
          disposers.push(ctx.slots.inject('main', () => ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
          }, () => h(App, { locale: ctx.locale }))));
        } catch (error) {
          console.warn('[dsh-english-coach] main panel registration failed', error);
        }

        return () => {
          for (const dispose of disposers.splice(0)) {
            try {
              dispose();
            } catch {
              // ignore duplicate-disposal races during plugin reload
            }
          }
        };
      },
    };
  },
});
`;

const STYLE_BLOCK = `
    // --- package stylesheet (claimed by the client module system) ----------
    // Bundle-plugin factories receive only \`require\`; CSS is injected here, at
    // factory materialization, so dsh-client-modules claims the <style> tag for
    // this package and removes it on unload/refresh.
    function injectPackageStyles() {
      if (typeof document === 'undefined' || !document.head) return () => {};
      const style = document.createElement('style');
      try {
        style.setAttribute('data-plugin', NS);
      } catch {
        // ignore attribute errors on exotic DOM mocks
      }
      style.textContent = CSS_CHUNKS.join('\\n');
      document.head.appendChild(style);
      return () => {
        try {
          style.remove();
        } catch {
          // ignore removal races during plugin teardown
        }
      };
    }

    // Materialize the package stylesheet now, so dsh-client-modules claims the
    // tag to this package (and removes it when the Client run is unloaded).
    injectPackageStyles();
`;

function banner(files) {
  const list = files.map((file) => ` *   ${file}`).join('\n');
  return `/* dsh-english-coach — generated Client half. Do not edit by hand.
 *
 * Sources concatenated by scripts/build-client.mjs:
${list}
 *
 * Built at ${new Date().toISOString()}
 */
`;
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Drop full-line comments and blank lines from a client source.
 *
 * The bundle is plain concatenated code (no source map), so keeping comment
 * blocks only inflates parse time. Lines inside template literals are kept:
 * a cheap backtick-parity tracker distinguishes CSS/markup text from code.
 */
function compactSource(source) {
  const out = [];
  let inTemplate = false;
  for (const line of source.split('\n')) {
    const trimmed = line.trim();
    if (!inTemplate && trimmed.startsWith('//')) continue;
    if (trimmed === '') continue;
    out.push(line);
    let escaped = false;
    for (const char of line) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === '`') inTemplate = !inTemplate;
    }
  }
  return out.join('\n');
}

async function readSource(relative) {
  const path = resolve(SRC, relative);
  if (!(await exists(path))) {
    throw new Error(`missing client source: ${relative}`);
  }
  const source = await readFile(path, 'utf8');
  if (/^\s*(?:import|export)\s/m.test(source)) {
    throw new Error(`${relative}: client sources must not use import/export (single factory closure)`);
  }
  if (source.includes('</script')) {
    throw new Error(`${relative}: source must not contain a </script sequence`);
  }
  return { relative, source };
}

async function main() {
  const args = process.argv.slice(2);
  const noCheck = args.includes('--no-check');
  // Explicit opt-in for authoring flows that build a partial bundle on purpose.
  // Normal builds are fail-fast: a missing/broken view must never ship a
  // silently incomplete client.js.
  const allowMissingViews = args.includes('--allow-missing-views');

  const parts = [];
  for (const file of PARTS) parts.push(await readSource(file));
  const views = [];
  const skipped = [];
  for (const file of VIEWS) {
    try {
      views.push(await readSource(file));
    } catch (error) {
      skipped.push({ file, message: error.message });
      console.warn(`[build-client] ${error.message} — view omitted`);
    }
  }
  if (skipped.length > 0 && !allowMissingViews) {
    throw new Error(
      `refusing to build: ${skipped.length} view source(s) failed (${skipped.map((item) => item.file).join(', ')}). ` +
      'Fix them, or pass --allow-missing-views for a partial authoring build.',
    );
  }

  const files = [...parts, ...views].map((item) => item.relative);
  const body = [...parts, ...views]
    .map((item) => `\n    // ===== ${item.relative} ${'='.repeat(Math.max(4, 66 - item.relative.length))}\n${compactSource(item.source).trimEnd()}\n`)
    .join('');

  const availableViews = views.map((item) => VIEW_COMPONENTS[item.relative]).filter(Boolean);
  const internals = `
    // --- test internals (consumed by scripts/verify-client.mjs) ------------
    const TEST_VIEWS = {};
${availableViews.map((name) => `    if (typeof ${name} === 'function') TEST_VIEWS['${name}'] = ${name};`).join('\n') || '    // (no view sources yet)'}
    if (typeof window !== 'undefined') {
      window.__dshEnglishCoachInternals = {
        views: TEST_VIEWS,
        app: typeof App === 'function' ? App : null,
        charts: {
          StatsBars: typeof StatsBars === 'function' ? StatsBars : null,
          StatsHeat: typeof StatsHeat === 'function' ? StatsHeat : null,
          StatsSkillRows: typeof StatsSkillRows === 'function' ? StatsSkillRows : null,
        },
        data: {
          onDemand: typeof REAL_DATA_PATHS === 'object' && REAL_DATA_PATHS ? Object.keys(REAL_DATA_PATHS).length : 0,
        },
        realData: {
          seed: typeof RealDataSeed === 'function' ? RealDataSeed : null,
          get: typeof RealDataGet === 'function' ? RealDataGet : null,
        },
        shadowing: {
          prepare: typeof ShadowingPrepare === 'function' ? ShadowingPrepare : null,
        },
        drafts: {
          key: typeof OutDraftKey === 'function' ? OutDraftKey : null,
          promptId: typeof OutDraftPromptId === 'function' ? OutDraftPromptId : null,
          hash: typeof OutDraftHash === 'function' ? OutDraftHash : null,
          read: typeof OutDraftRead === 'function' ? OutDraftRead : null,
          write: typeof OutDraftWrite === 'function' ? OutDraftWrite : null,
          clear: typeof OutDraftClear === 'function' ? OutDraftClear : null,
          slotKey: typeof OutDraftSlotKey === 'function' ? OutDraftSlotKey : null,
          slotWrite: typeof OutDraftSlotWrite === 'function' ? OutDraftSlotWrite : null,
          slotRead: typeof OutDraftSlotRead === 'function' ? OutDraftSlotRead : null,
          resumeLatest: typeof OutDraftResumeLatest === 'function' ? OutDraftResumeLatest : null,
        },
        dailyFlow: {
          build: typeof DailyFlowBuild === 'function' ? DailyFlowBuild : null,
          cta: typeof DailyFlowCta === 'function' ? DailyFlowCta : null,
        },
      };
    }
`;

  // A visible build id lets the user (and us) confirm which client bundle the
  // open page actually loaded: Settings → About shows it.
  const buildId = new Date().toISOString();
  const output = `${banner(files)}
window.__ModuleLoader__.load({
  id: 'dsh-english-coach',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;
    const BUILD_ID = ${JSON.stringify(buildId)};
    try { window.__dshEnglishCoachBuild = BUILD_ID; } catch (error) {}
${body}${STYLE_BLOCK}${internals}${FOOTER}`;

  // Write through a temp file and only replace client.js after `node --check`
  // passes. The profile runs with `patchReload:live`, so a half-written or
  // syntactically broken bundle would otherwise be picked up on the next reload.
  const tmp = `${OUT}.tmp-${process.pid}.js`;
  try {
    await writeFile(tmp, output);
    if (!noCheck) {
      await execFileAsync(process.execPath, ['--check', tmp]);
    }
    await rename(tmp, OUT);
  } catch (error) {
    await rm(tmp, { force: true });
    throw error;
  }
  const info = await stat(OUT);
  console.log(`[build-client] wrote ${OUT} (${(info.size / 1024).toFixed(1)} KiB) from ${parts.length} parts + ${views.length} views`);
  if (availableViews.length !== VIEWS.length) {
    const missing = VIEWS.filter((file) => !files.includes(file));
    console.warn(`[build-client] missing views: ${missing.join(', ')}`);
  }
  console.log(`[build-client] bundled views: ${availableViews.join(', ') || '(none)'}`);

  if (!noCheck) {
    console.log('[build-client] node --check ok');
  }
}

main().catch((error) => {
  console.error('[build-client] failed:', error);
  process.exitCode = 1;
});

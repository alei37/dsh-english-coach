#!/usr/bin/env node
/**
 * Offline verification for the generated Client half.
 *
 * The DSH Web UI loads `client.js` as one `window.__ModuleLoader__.load({...})`
 * call. This script runs that file in a `node:vm` sandbox with a mock React
 * implementation, then:
 *   1. checks the module shape (id, inject, apply);
 *   2. runs `apply()` against a mock client context and asserts the locale
 *      dictionaries, stylesheet, sidebar row and main panel are registered;
 *   3. shallow-renders App and every bundled view with realistic props so
 *      undefined helpers / bad top-level code surface before install.
 *
 * Usage:
 *   node scripts/verify-client.mjs            # warnings are non-fatal
 *   node scripts/verify-client.mjs --strict   # any warning = failure
 *   node scripts/verify-client.mjs --allow-missing-views
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT_PATH = join(PKG_ROOT, 'client.js');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const allowMissingViews = args.includes('--allow-missing-views');

const EXPECTED_VIEWS = [
  'DashboardView',
  'StatsView',
  'VocabularyView',
  'ListeningView',
  'ReadingView',
  'WritingView',
  'TranslationView',
  'SpeakingView',
  'ShadowingView',
  'SettingsView',
];

const failures = [];
const warnings = [];
const passes = [];

function fail(message) {
  failures.push(message);
}

function warn(message) {
  warnings.push(message);
}

function pass(message) {
  passes.push(message);
}

// --------------------------------------------------------------- mock React
function createReactMock() {
  const hookState = { current: null };

  function requireHooks(label) {
    if (!hookState.current) throw new Error(`${label} called outside a component render`);
    return hookState.current;
  }

  function nextHook(init) {
    const ctx = requireHooks('hook');
    const index = ctx.index++;
    if (!(index in ctx.hooks)) ctx.hooks[index] = init();
    return ctx.hooks[index];
  }

  const hooks = {
    useState(initial) {
      const slot = nextHook(() => ({ value: typeof initial === 'function' ? initial() : initial }));
      const setValue = (next) => {
        slot.value = typeof next === 'function' ? next(slot.value) : next;
      };
      return [slot.value, setValue];
    },
    useReducer(reducer, initial) {
      const slot = nextHook(() => ({ value: typeof initial === 'function' ? initial() : initial }));
      const dispatch = (action) => {
        slot.value = reducer(slot.value, action);
      };
      return [slot.value, dispatch];
    },
    useRef(value) {
      return nextHook(() => ({ current: value }));
    },
    useMemo(factory) {
      return nextHook(() => factory());
    },
    useCallback(fn) {
      return nextHook(() => fn);
    },
    useEffect() {},
    useLayoutEffect() {},
    useInsertionEffect() {},
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
      return typeof getServerSnapshot === 'function' ? getServerSnapshot() : getSnapshot();
    },
    useContext() {
      return {};
    },
    useImperativeHandle() {},
    useDebugValue() {},
    useId() {
      return nextHook(() => `id-${hookState.current ? hookState.current.index : 0}`);
    },
    useDeferredValue(value) {
      return value;
    },
    useTransition() {
      return [false, (fn) => (typeof fn === 'function' ? fn() : undefined)];
    },
    startTransition(fn) {
      if (typeof fn === 'function') fn();
    },
  };

  function createContext(defaultValue) {
    return {
      _currentValue: defaultValue,
      Provider(props) {
        return props && props.children;
      },
      Consumer(props) {
        return props && typeof props.children === 'function' ? props.children(defaultValue) : null;
      },
    };
  }

  function flattenChildren(children) {
    if (children.length === 0) return undefined;
    if (children.length === 1) return children[0];
    return children;
  }

  return {
    createElement(type, props, ...children) {
      const elementProps = Object.assign({}, props || {});
      delete elementProps.children;
      const merged = flattenChildren(children);
      if (merged !== undefined) elementProps.children = merged;
      return { $$typeof: Symbol.for('react.element'), type, props: elementProps };
    },
    Fragment: Symbol.for('react.fragment'),
    memo: (component) => component,
    forwardRef: (render) => render,
    createContext,
    cloneElement: (element, props, ...children) => ({
      $$typeof: Symbol.for('react.element'),
      type: element && element.type,
      props: Object.assign({}, element && element.props, props || {}),
    }),
    isValidElement: (value) => Boolean(value && value.$$typeof === Symbol.for('react.element')),
    Children: {
      map(children, fn) {
        if (Array.isArray(children)) return children.map((child, index) => fn(child, index));
        return children == null ? [] : fn(children, 0);
      },
      toArray(children) {
        return Array.isArray(children) ? children : children == null ? [] : [children];
      },
      only(children) {
        return children;
      },
    },
    ...hooks,
    __pushHookContext() {
      const previous = hookState.current;
      hookState.current = { hooks: [], index: 0 };
      return previous;
    },
    __popHookContext(previous) {
      hookState.current = previous;
    },
  };
}

// --------------------------------------------------------------- mini renderer
function createRenderer(React) {
  function render(node) {
    if (node == null || typeof node === 'boolean') return null;
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(render);
    if (!node || typeof node !== 'object') return null;

    if (node.type === React.Fragment) {
      return render(node.props && node.props.children);
    }
    if (typeof node.type === 'function') {
      const previous = React.__pushHookContext();
      try {
        return render(node.type(node.props || {}));
      } finally {
        React.__popHookContext(previous);
      }
    }
    return {
      type: node.type,
      props: node.props,
      children: render(node.props && node.props.children),
    };
  }

  return { render };
}

// --------------------------------------------------------------- mock client ctx
function createClientContext(React) {
  const localeRegistrations = [];
  const styleSheets = [];
  const slotRegistrations = [];
  const injectedSlots = [];

  const dictionaries = {
    zh: { panel: '英语教练' },
    en: { panel: 'English Coach' },
  };

  const locale = {
    getSnapshot: () => ({ active: 'zh', locales: ['zh', 'en'], revision: 1 }),
    subscribe: () => () => {},
    setLocale: () => {},
    register: (namespace, localeId, dictionary) => {
      localeRegistrations.push({ namespace, localeId, dictionary });
      return () => {};
    },
    bind: () => (key) => (dictionaries.zh[key] !== undefined ? dictionaries.zh[key] : key),
  };

  const ctx = {
    locale,
    styles: {
      insert(css) {
        styleSheets.push(css);
        return () => {};
      },
    },
    slots: {
      inject(slotName, callback) {
        injectedSlots.push(slotName);
        const dispose = callback();
        return typeof dispose === 'function' ? dispose : () => {};
      },
      register(registration, component) {
        slotRegistrations.push({ slot: registration.name, registration, component });
        return () => {};
      },
    },
  };

  return { ctx, locale, localeRegistrations, styleSheets, slotRegistrations, injectedSlots };
}

// --------------------------------------------------------------- mock props
function readJsonFile(name) {
  try {
    return JSON.parse(readFileSync(join(PKG_ROOT, 'data', name), 'utf8'));
  } catch (error) {
    return null;
  }
}

function buildMockProps(locale) {
  const profile = {
    examDate: '2026-12-19',
    targetScore: 500,
    dailyNewWords: 20,
    dailyReviewLimit: 200,
    dailyMinutes: 45,
    examTrack: 'both',
    ieltsTargetBand: 6.5,
    ieltsExamDate: '2027-03-06',
    skipBasicWords: false,
  };
  const stats = {
    totalWords: 128,
    newCount: 40,
    learningCount: 35,
    reviewingCount: 40,
    releasedCount: 8,
    masteredCount: 5,
    dueNow: 12,
    dueToday: 20,
    today: { reviews: 6, newWords: 10, minutes: 22 },
    streak: { current: 3, best: 7 },
    exam: {
      date: '2026-12-19',
      daysLeft: 33,
      targetScore: 500,
      track: 'both',
      ielts: { date: '2027-03-06', daysLeft: 79, targetBand: 6.5 },
    },
    accuracy7d: 0.72,
    heatmap: Array.from({ length: 14 }, (_, index) => ({ date: `2026-11-${String(3 + index).padStart(2, '0')}`, count: index % 4 })),
  };
  const settings = {
    ttsRate: 0.95,
    ttsVoice: '',
    autoPlay: true,
    showTranslation: true,
    soundEffects: true,
  };
  const contentSummary = {
    careful: 4,
    cloze: 3,
    matching: 2,
    listening: 4,
    lectures: 3,
    writing: 8,
    translation: 8,
    speaking: 10,
    exam: 3,
    reading: 9,
  };
  const bootstrap = {
    profile,
    stats,
    settings,
    contentSummary,
    words: { total: 14942, counts: { cet4: 3849, cet6: 5407, ielts: 5040, both: 3042 } },
    ai: { available: true, model: 'deepseek-chat' },
    today: '2026-11-16',
    outputSummary: { writing: 2, translation: 1, speaking: 1, lastAt: '2026-11-16T11:00:00.000Z' },
    tabs: [
      'dashboard', 'stats', 'vocabulary', 'listening', 'reading',
      'writing', 'translation', 'speaking', 'shadowing',
    ],
    exam: {
      date: '2026-12-19',
      daysLeft: 33,
      track: 'both',
      ielts: { date: '2027-03-06', daysLeft: 79, targetBand: 6.5 },
    },
  };
  const exportState = {
    version: 1,
    profile,
    words: {
      abandon: { word: 'abandon', srs: { state: 'review', reps: 4 }, context: 'They had to abandon the plan.' },
      ability: { word: 'ability', srs: { state: 'learning', reps: 1 } },
      cluster: { word: 'cluster', srs: { state: 'new', reps: 0 } },
    },
    days: {
      '2026-11-16': { reviews: 24, newWords: 12, listening: 2, reading: 1, writing: 1, translation: 0, speaking: 1, minutes: 18 },
      '2026-11-15': { reviews: 40, newWords: 8, listening: 0, reading: 2, writing: 0, translation: 1, speaking: 0, minutes: 32 },
      '2026-11-13': { reviews: 12, newWords: 4, listening: 1, reading: 0, writing: 0, translation: 0, speaking: 0, minutes: 9 },
    },
    practice: {
      reading: { 'rc-01': { attempts: 3, bestCorrect: 4, total: 5, lastAt: '2026-11-16T10:00:00.000Z' } },
      listening: { 'l-lc-01': { attempts: 2, bestCorrect: 3, total: 4, lastAt: '2026-11-15T10:00:00.000Z' } },
      writing: { 'w-01': { attempts: 2, lastAt: '2026-11-16T11:00:00.000Z', lastScore: 11, band: 'B', lastText: '', lastFeedback: null } },
      translation: { 't-01': { attempts: 1, lastAt: '2026-11-14T11:00:00.000Z', lastScore: 8.5, band: 'C', lastText: '', lastFeedback: null } },
      speaking: { 's-01': { attempts: 2, lastAt: '2026-11-16T12:00:00.000Z', lastNotes: '' } },
    },
    exam: { history: [] },
    settings,
    streak: { current: 3, best: 7 },
    activity: [{ at: '2026-11-16T10:00:00.000Z', kind: 'review', title: '复习了 24 个词汇' }],
  };
  const examHistory = {
    items: [
      { id: 'ex-1', at: '2026-11-10T09:00:00.000Z', title: 'CET-6 模拟卷 1', total: 452, sections: {}, scaled: {}, durationSec: 7200 },
      { id: 'ex-2', at: '2026-11-14T09:00:00.000Z', title: 'CET-6 模拟卷 2', total: 488, sections: {}, scaled: {}, durationSec: 7000 },
    ],
  };
  return {
    api: {
      get: async (path) => {
        if (path === '/data/export') return exportState;
        if (path === '/exam/history') return examHistory;
        if (path === '/data/real-reading') return readJsonFile('real-reading.json');
        if (path === '/data/listening-bank') return readJsonFile('listening-bank.json');
        if (path === '/data/listening-answers') return readJsonFile('listening-answers.json');
        if (path === '/data/listening-overrides') return readJsonFile('real-listening-answers.json');
        if (path === '/data/shadowing') return readJsonFile('shadowing.json');
        if (path === '/data/shadowing-audio') return readJsonFile('shadowing-audio.json');
        if (path.indexOf('/data/open-prompts') === 0) {
          return {
            version: 1,
            updatedAt: '2026-12-17',
            total: 2,
            items: [
              {
                id: 'cet6-w-202506-s1', exam: 'cet6', kind: 'writing', subtype: 'essay',
                year: 2025, month: 6, set: 1, title: '过度依赖 AI', prompt: 'For this part...', minutes: 30,
              },
              {
                id: 'ielts-w2-c14-t1', exam: 'ielts', kind: 'writing', subtype: 'task2',
                year: 2019, title: 'Public health', prompt: 'Some people think...', minutes: 40,
              },
            ],
          };
        }
        if (path.indexOf('/output/history') === 0) return { kind: '', total: 0, items: [] };
        return null;
      },
      post: async () => null,
    },
    realSummary: {
      readingPapers: 27,
      readingSections: 82,
      listeningPapers: 27,
      shadowingSections: 13,
      shadowingSentences: 124,
    },
    bootstrap,
    stats,
    profile,
    settings,
    contentSummary,
    wordsInfo: bootstrap.words,
    ai: bootstrap.ai,
    today: bootstrap.today,
    examInfo: bootstrap.exam,
    appearance: 'system',
    effectiveAppearance: 'light',
    onAppearanceChange() {},
    reload() {},
    go() {},
    toast() {},
    L: (zh, en) => zh || en,
    locale,
  };
}

// --------------------------------------------------------------- main
function main() {
  let source;
  try {
    source = readFileSync(CLIENT_PATH, 'utf8');
  } catch (error) {
    console.error(`❌ cannot read ${CLIENT_PATH}: ${error && error.message}`);
    process.exit(1);
  }

  const React = createReactMock();
  const { render } = createRenderer(React);
  /** CSS text captured from <style> tags the factory injected. */
  const injectedCss = [];

  const sandbox = {
    console: { log() {}, warn() {}, error() {}, info() {} },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
    URL,
    Blob: class Blob {},
    FormData: class FormData {},
    fetch: async () => {
      throw new Error('network disabled in verify-client');
    },
    navigator: { language: 'zh-CN', languages: ['zh-CN'], userAgent: 'verify-client' },
    document: (() => {
      function makeElement(tagName) {
        return {
          tagName: String(tagName || '').toUpperCase(),
          style: {},
          attributes: {},
          textContent: '',
          setAttribute(name, value) {
            this.attributes[name] = value;
          },
          getAttribute(name) {
            return this.attributes[name];
          },
          appendChild() {},
          remove() {},
          attachShadow: () => ({ appendChild() {} }),
        };
      }
      return {
        createElement: (tagName) => makeElement(tagName),
        createElementNS: (_namespace, tagName) => makeElement(tagName),
        head: {
          appendChild(element) {
            if (element && element.tagName === 'STYLE') injectedCss.push(String(element.textContent || ''));
          },
          removeChild() {},
        },
        body: { appendChild() {}, removeChild() {} },
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener() {},
        removeEventListener() {},
        visibilityState: 'visible',
      };
    })(),
  };
  const localStore = Object.create(null);
  sandbox.window = {
    document: sandbox.document,
    navigator: sandbox.navigator,
    location: { href: 'http://127.0.0.1:3080/', origin: 'http://127.0.0.1:3080' },
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: {
      getItem(key) {
        const name = String(key);
        return Object.prototype.hasOwnProperty.call(localStore, name) ? localStore[name] : null;
      },
      setItem(key, value) { localStore[String(key)] = String(value); },
      removeItem(key) { delete localStore[String(key)]; },
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    speechSynthesis: undefined,
    SpeechSynthesisUtterance: undefined,
    MediaRecorder: undefined,
    AudioContext: undefined,
    webkitAudioContext: undefined,
    __ModuleLoader__: {
      load(options) {
        sandbox.__loadOptions = options;
      },
    },
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox.window;

  const context = vm.createContext(sandbox);
  try {
    vm.runInContext(source, context, { filename: 'client.js', timeout: 10000 });
  } catch (error) {
    fail(`client.js threw while loading: ${error && error.stack ? error.stack.split('\n')[0] : error}`);
    return report();
  }

  const loadOptions = sandbox.__loadOptions;
  if (!loadOptions || typeof loadOptions !== 'object') {
    fail('client.js never called window.__ModuleLoader__.load()');
    return report();
  }
  if (loadOptions.id !== 'dsh-english-coach') fail(`unexpected module id: ${JSON.stringify(loadOptions.id)}`);
  else pass(`module id = ${loadOptions.id}`);
  if (typeof loadOptions.factory !== 'function') {
    fail('module loader `factory` is not a function');
    return report();
  }

  let mod;
  const required = [];
  try {
    mod = loadOptions.factory((id) => {
      required.push(id);
      if (id === 'react') return React;
      throw new Error(`client.js required unexpected module: ${id}`);
    });
  } catch (error) {
    fail(`factory threw: ${error && error.stack ? error.stack.split('\n').slice(0, 2).join(' | ') : error}`);
    return report();
  }
  if (!required.includes('react')) fail('factory did not require("react")');
  if (!Array.isArray(mod.inject) || !mod.inject.includes('slots') || !mod.inject.includes('locale')) {
    fail(`module.inject should include slots+locale, got ${JSON.stringify(mod && mod.inject)}`);
  } else {
    pass(`inject = ${JSON.stringify(mod.inject)}`);
  }
  if (typeof mod.apply !== 'function') {
    fail('module.apply is not a function');
    return report();
  }

  const {
    ctx, locale, localeRegistrations, styleSheets, slotRegistrations, injectedSlots,
  } = createClientContext(React);
  let cleanup;
  try {
    cleanup = mod.apply(ctx);
  } catch (error) {
    fail(`apply() threw: ${error && error.stack ? error.stack.split('\n').slice(0, 2).join(' | ') : error}`);
    return report();
  }

  const namespaces = new Set(localeRegistrations.map((entry) => entry.namespace));
  for (const namespace of namespaces) {
    const ids = localeRegistrations.filter((entry) => entry.namespace === namespace).map((entry) => entry.localeId).sort();
    if (!ids.includes('zh') || !ids.includes('en')) warn(`locale namespace "${namespace}" missing zh/en dictionaries (got ${ids.join(',')})`);
  }
  if (localeRegistrations.length === 0) fail('no locale dictionaries registered');
  else pass(`locale dictionaries: ${localeRegistrations.length}`);

  const css = [...injectedCss, ...styleSheets].join('\n');
  if (injectedCss.length === 0 && styleSheets.length === 0) fail('no package stylesheet was injected');
  else {
    if (!css.includes('--dsw-alias-')) fail('injected CSS uses no --dsw-alias-* theme tokens');
    if (!/ec-[a-z0-9-]+/.test(css)) warn('injected CSS defines no ec-* classes');
    const themeChecks = [
      ['light palette', css.includes('.ec-root[data-appearance="light"]')],
      ['dark palette', css.includes('.ec-root[data-appearance="dark"]')],
      ['dark base #0c1017', css.includes('--ec-bg: #0c1017')],
      ['dark card #141923', css.includes('--ec-surface: #141923')],
      ['dark input #1b2230', css.includes('--ec-surface-2: #1b2230')],
      ['dark overlay #202838', css.includes('--ec-surface-3: #202838')],
      ['dark brand #7c93ff', css.includes('--ec-brand: #7c93ff')],
      ['dark border 8%', css.includes('rgba(255, 255, 255, .08)')],
      ['dark ok/warn/bad', css.includes('--ec-ok: #34d399') && css.includes('--ec-warn: #fbbf24') && css.includes('--ec-bad: #f87171')],
      ['tab badge token', css.includes('--ec-tab-badge-bg') && css.includes('var(--ec-tab-badge-bg)')],
      ['no badge blackening', !css.includes('var(--ec-brand) 82%, #000')],
      ['no white-mixed brand gradient', !css.includes('color-mix(in srgb, var(--ec-brand) 82%, #fff)')],
      ['audio color-scheme dark', css.includes('color-scheme: dark')],
    ];
    const failedTheme = themeChecks.filter((entry) => !entry[1]).map((entry) => entry[0]);
    if (failedTheme.length) fail(`theme contract missing: ${failedTheme.join(' / ')}`);
    else pass(`theme palettes: ${themeChecks.length} contract checks`);
    pass(`stylesheet: ${(css.length / 1024).toFixed(1)} KiB (${injectedCss.length} <style> tag)`);
  }

  if (!injectedSlots.includes('sidebar.panellist')) fail('sidebar.panellist was not injected');
  if (!injectedSlots.includes('main')) fail('main slot was not injected');
  const sidebar = slotRegistrations.find((entry) => entry.slot === 'sidebar.panellist');
  if (!sidebar) fail('sidebar row registration missing');
  else {
    if (!sidebar.registration.label || typeof sidebar.registration.label !== 'function') warn('sidebar label is not a function');
    else {
      let label = '';
      try {
        label = String(sidebar.registration.label());
      } catch (error) {
        fail(`sidebar label threw: ${error && error.message}`);
      }
      if (!label) warn('sidebar label() returned an empty string');
      pass(`sidebar row: id=${sidebar.registration.id} order=${sidebar.registration.order} label="${label}"`);
    }
    if (typeof sidebar.component !== 'function') fail('sidebar component is not a function');
  }
  const main = slotRegistrations.find((entry) => entry.slot === 'main');
  if (!main) fail('main panel registration missing');
  else {
    if (main.registration.key !== 'english-coach') fail(`main key should be english-coach, got ${JSON.stringify(main.registration.key)}`);
    if (typeof main.component !== 'function') fail('main panel component is not a function');
    else pass('main panel registered: key=english-coach');
  }
  if (typeof cleanup !== 'function') warn('apply() did not return a cleanup function');
  else {
    try {
      cleanup();
      pass('cleanup ran without throwing');
    } catch (error) {
      fail(`cleanup threw: ${error && error.message}`);
    }
  }

  // --- render smoke tests -------------------------------------------------
  const internals = sandbox.window && sandbox.window.__dshEnglishCoachInternals;
  if (!internals) {
    fail('client.js did not expose window.__dshEnglishCoachInternals (rebuild with current build-client.mjs)');
    return report();
  }
  const props = buildMockProps(locale);
  function collectClassNames(node, out) {
    if (!node) return out;
    if (Array.isArray(node)) {
      for (const child of node) collectClassNames(child, out);
      return out;
    }
    if (typeof node !== 'object') return out;
    const className = node.props && node.props.className;
    if (typeof className === 'string') {
      for (const name of className.split(/\s+/)) if (name) out.push(name);
    }
    collectClassNames(node.children, out);
    return out;
  }
  function findDataAttribute(node, attribute) {
    if (!node) return null;
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = findDataAttribute(child, attribute);
        if (found !== null) return found;
      }
      return null;
    }
    if (typeof node !== 'object') return null;
    if (node.props && node.props[attribute] !== undefined) return node.props[attribute];
    return findDataAttribute(node.children, attribute);
  }
  if (typeof internals.app !== 'function') fail('App component not exposed by build');
  else {
    try {
      const tree = render(React.createElement(internals.app, { locale }));
      pass('App renders without throwing');
      const classes = collectClassNames(tree, []);
      const appearanceButtons = classes.filter((name) => name === 'ec-appearance-btn').length;
      const tabButtons = classes.filter((name) => name === 'ec-tab').length;
      const separators = classes.filter((name) => name === 'ec-tab-sep').length;
      const rootAppearance = findDataAttribute(tree, 'data-appearance');
      if (appearanceButtons !== 3) fail(`appearance switcher should expose 3 states, got ${appearanceButtons}`);
      else pass('appearance switcher: 3 states');
      if (tabButtons !== 9) fail(`main tab bar should have 9 tabs (settings moved to header), got ${tabButtons}`);
      else pass('main tab bar: 9 tabs');
      if (separators !== 2) fail(`tab groups should insert 2 separators, got ${separators}`);
      else pass('tab groups: 2 separators');
      if (rootAppearance !== 'light' && rootAppearance !== 'dark') fail(`root data-appearance should resolve to light/dark, got ${String(rootAppearance)}`);
      else pass(`root appearance resolved: ${rootAppearance}`);
      if (classes.indexOf('ec-header-gear') < 0) fail('settings gear button missing from header');
      else pass('header settings gear present');

      // Stored manual preference wins over the system default.
      localStore['dsh-english-coach:appearance'] = JSON.stringify('dark');
      const darkTree = render(React.createElement(internals.app, { locale }));
      const darkRoot = findDataAttribute(darkTree, 'data-appearance');
      if (darkRoot !== 'dark') fail(`stored dark preference did not resolve to dark (got ${String(darkRoot)})`);
      else pass('stored appearance=dark resolves dark');
      delete localStore['dsh-english-coach:appearance'];

      // system mode follows prefers-color-scheme.
      const originalMatchMedia = sandbox.window.matchMedia;
      sandbox.window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
      const systemTree = render(React.createElement(internals.app, { locale }));
      const systemRoot = findDataAttribute(systemTree, 'data-appearance');
      sandbox.window.matchMedia = originalMatchMedia;
      if (systemRoot !== 'dark') fail(`system mode did not follow prefers-color-scheme: dark (got ${String(systemRoot)})`);
      else pass('system mode follows prefers-color-scheme');
    } catch (error) {
      fail(`App render failed: ${error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error}`);
    }
  }

  // Seed the on-demand payloads so the real-only views render their full
  // (non-loading) branches instead of the entry/loading placeholders.
  const seed = internals.realData && internals.realData.seed;
  if (typeof seed === 'function') {
    seed('reading', readJsonFile('real-reading.json'));
    seed('listening', readJsonFile('listening-bank.json'));
    seed('answers', readJsonFile('listening-answers.json'));
    seed('overrides', readJsonFile('real-listening-answers.json'));
    seed('shadowing', readJsonFile('shadowing.json'));
    seed('shadowingAudio', readJsonFile('shadowing-audio.json'));
    const prepare = internals.shadowing && internals.shadowing.prepare;
    if (typeof prepare === 'function') prepare(readJsonFile('shadowing.json'));
    pass('on-demand payloads seeded for view render');
  }

  const bundledViews = Object.keys(internals.views || {});
  for (const name of EXPECTED_VIEWS) {
    if (!bundledViews.includes(name)) {
      const message = `view component missing: ${name}`;
      if (allowMissingViews) warn(message);
      else fail(message);
      continue;
    }
    try {
      render(React.createElement(internals.views[name], props));
      pass(`${name} renders without throwing`);
    } catch (error) {
      fail(`${name} render failed: ${error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error}`);
    }
  }

  // --- on-demand real-exam data (loaded from disk, not from the bundle) ----
  const data = internals.data || {};
  if (!data.onDemand || data.onDemand < 5) {
    fail(`on-demand data map missing: ${JSON.stringify(data)}`);
  } else {
    pass(`on-demand data endpoints: ${data.onDemand}`);
  }
  const readJson = (name) => {
    try {
      return JSON.parse(readFileSync(join(PKG_ROOT, 'data', name), 'utf8'));
    } catch (error) {
      return null;
    }
  };
  const realReading = readJson('real-reading.json');
  const readingPapers = realReading && Array.isArray(realReading.papers) ? realReading.papers : [];
  const readingSections = readingPapers.reduce((sum, paper) => sum + ((paper.sections || []).length), 0);
  if (readingSections < 60 || readingPapers.length < 10) {
    fail(`real reading data missing or too small: ${readingPapers.length} papers / ${readingSections} sections`);
  } else {
    pass(`real reading data: ${readingPapers.length} papers / ${readingSections} sections`);
  }
  const listeningBank = readJson('listening-bank.json');
  const listeningPapers = listeningBank ? Object.keys(listeningBank).filter((key) => key.charAt(0) !== '_').length : 0;
  if (listeningPapers < 20) {
    fail(`listening bank missing or too small: ${listeningPapers} papers`);
  } else {
    pass(`real listening bank: ${listeningPapers} papers (on demand)`);
  }
  const overrides = readJson('real-listening-answers.json');
  const overrideCount = overrides && overrides.answers ? Object.keys(overrides.answers).length : 0;
  if (overrideCount < 10) {
    fail(`real listening answer overrides missing: ${overrideCount}`);
  } else {
    pass(`real listening answers: ${overrideCount} papers`);
  }
  const manifest = readJson('listening-answers.json');
  const manifestPapers = manifest && manifest.papers ? Object.keys(manifest.papers).length : 0;
  if (manifestPapers < 20) {
    fail(`listening answer manifest missing or too small: ${manifestPapers}`);
  } else {
    const entries = Object.values(manifest.papers || {}).filter(Boolean);
    const conflicting = entries.filter((entry) => entry.confidence === 'conflicting').length;
    const unverified = entries.filter((entry) => entry.confidence === 'unverified').length;
    pass(`listening answer manifest: ${manifestPapers} papers (${conflicting} disputed, ${unverified} unverified)`);
  }
  const shadowingAudio = readJson('shadowing-audio.json');
  const audioUnits = shadowingAudio && shadowingAudio.units ? Object.keys(shadowingAudio.units).length : 0;
  const audioParts = shadowingAudio && shadowingAudio.units
    ? Object.values(shadowingAudio.units).reduce((sum, entry) => sum + ((entry && entry.parts) ? entry.parts.length : 0), 0)
    : 0;
  if (audioUnits < 100 || audioParts < audioUnits) {
    fail(`pre-generated shadowing audio manifest missing or too small: ${audioUnits} units / ${audioParts} parts`);
  } else {
    pass(`shadowing standard audio: ${audioUnits} sentences / ${audioParts} mp3 parts (local)`);
  }
  const prompts = readJson('open-prompts.json');
  const promptItems = prompts && Array.isArray(prompts.items) ? prompts.items : [];
  const validPrompts = promptItems.filter((item) => item && item.id && item.prompt && /^https:\/\//.test(String(item.source || ''))
    && (item.exam === 'cet6' || item.exam === 'ielts')
    && ['writing', 'translation', 'speaking'].includes(item.kind));
  const promptIds = new Set(validPrompts.map((item) => item.id));
  if (validPrompts.length < 20 || promptIds.size !== validPrompts.length) {
    fail(`open prompt bank missing/duplicated: ${validPrompts.length} valid items (${promptIds.size} unique ids)`);
  } else {
    const kinds = validPrompts.reduce((acc, item) => {
      acc[item.kind] = (acc[item.kind] || 0) + 1;
      return acc;
    }, {});
    pass(`open prompt bank: ${validPrompts.length} verified prompts (${Object.entries(kinds).map(([key, value]) => `${key}:${value}`).join(' ')})`);
  }

  // --- stats chart helpers -------------------------------------------------
  const charts = internals.charts || {};
  const chartCases = [
    ['bars', () => render(React.createElement(charts.StatsBars, {
      dates: ['2026-11-14', '2026-11-15', '2026-11-16'],
      days: { '2026-11-15': { reviews: 12, newWords: 4 }, '2026-11-16': { reviews: 3, newWords: 0 } },
    }))],
    ['bars-empty', () => render(React.createElement(charts.StatsBars, { dates: [], days: {} }))],
    ['heat', () => render(React.createElement(charts.StatsHeat, {
      dates: ['2026-11-15', '2026-11-16'],
      days: { '2026-11-16': { reviews: 2, newWords: 1, minutes: 10 } },
    }))],
    ['skill-rows', () => {
      const rows = charts.StatsSkillRows({
        reading: { 'rc-01': { attempts: 2, bestCorrect: 4, total: 5 } },
        listening: { 'l-lc-01': { attempts: 1, bestCorrect: 3, total: 4 } },
        writing: { 'w-01': { attempts: 1, lastScore: 11 } },
        translation: { 't-01': { attempts: 1, lastScore: 8.5 } },
        speaking: { 's-01': { attempts: 2 } },
      });
      if (!Array.isArray(rows) || rows.length !== 2) throw new Error('expected 2 skill rows (listening + reading only)');
      if (rows[0].id !== 'listening' || rows[1].id !== 'reading') throw new Error('unexpected skill row ids: ' + rows.map((row) => row.id).join(','));
    }],
  ];
  for (const pair of chartCases) {
    if (!charts.StatsBars) {
      warn('stats chart helpers are not exposed by build (skip chart checks)');
      break;
    }
    try {
      pair[1]();
      pass(`stats chart renders: ${pair[0]}`);
    } catch (error) {
      fail(`stats chart ${pair[0]} failed: ${error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error}`);
    }
  }

  return report();

  function report() {
    for (const message of passes) console.log(`  ✓ ${message}`);
    for (const message of warnings) console.log(`  ! ${message}`);
    for (const message of failures) console.error(`  ✗ ${message}`);
    const fatalWarnings = strict && warnings.length > 0;
    if (failures.length > 0 || fatalWarnings) {
      console.error(`\n❌ verify-client failed — ${failures.length} error(s), ${warnings.length} warning(s)`);
      process.exitCode = 1;
    } else {
      console.log(`\n✅ verify-client ok — ${passes.length} checks, ${warnings.length} warning(s)`);
    }
  }
}

main();

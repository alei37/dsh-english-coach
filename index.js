/**
 * Host half of `dsh-english-coach`.
 *
 * Owns only wiring: resolve the data directory, load the ECDICT index, build
 * the store / SRS / content / AI modules, then hand them to the route and tool
 * registries. No React or browser code lives here; the Client half talks to us
 * over `/english-coach/api/*` (see `lib/routes.js`).
 *
 * Storage: `${DSH_HOME:-~/.dsh}/english-coach/state.json` (override with the
 * plugin config `dataDir`).
 */
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadWords } from './lib/words.js';
import { createStore } from './lib/store.js';
import { createSrs } from './lib/srs.js';
import { createContent } from './lib/content.js';
import { createAi } from './lib/ai.js';
import { createWordAudio } from './lib/word-audio.js';
import { registerRoutes } from './lib/routes.js';
import { registerTools } from './lib/tools.js';

const PKG_ROOT = dirname(fileURLToPath(import.meta.url));
const LOG_PREFIX = '[dsh-english-coach]';

/** Best-effort logger handed to the modules (they only use warn/error in practice). */
const logger = {
  info: (...args) => console.log(LOG_PREFIX, ...args),
  warn: (...args) => console.warn(LOG_PREFIX, ...args),
  error: (...args) => console.error(LOG_PREFIX, ...args),
};

function expandHome(path) {
  if (path === '~') return homedir();
  if (path.startsWith('~/')) return join(homedir(), path.slice(2));
  return path;
}

function resolveConfig(raw) {
  const config = raw && typeof raw === 'object' ? raw : {};
  const configured = typeof config.dataDir === 'string' && config.dataDir.trim()
    ? resolve(expandHome(config.dataDir.trim()))
    : null;
  const fallback = join(process.env.DSH_HOME ? expandHome(process.env.DSH_HOME) : join(homedir(), '.dsh'), 'english-coach');
  return {
    dataDir: configured || fallback,
    wordsPath: join(PKG_ROOT, 'data/words.json'),
    contentDir: join(PKG_ROOT, 'data'),
  };
}

/**
 * Make a module-like AI facade for the tool registry: tools always receive an
 * object, while routes get the live getter (`ai` may finish initializing after
 * routes are registered).
 */
function createAiFacade(getAi) {
  const requireAi = (name) => {
    const ai = getAi();
    if (!ai) {
      const error = new Error('AI 未配置：请在 DSH 设置里选择默认模型');
      error.code = 'AI_UNAVAILABLE';
      throw error;
    }
    return ai[name].bind(ai);
  };
  return {
    available: () => {
      const ai = getAi();
      return Boolean(ai && typeof ai.available === 'function' && ai.available());
    },
    modelLabel: () => {
      const ai = getAi();
      return ai && typeof ai.modelLabel === 'function' ? ai.modelLabel() : '';
    },
    gradeWriting: (...args) => requireAi('gradeWriting')(...args),
    gradeTranslation: (...args) => requireAi('gradeTranslation')(...args),
    gradeSpeaking: (...args) => requireAi('gradeSpeaking')(...args),
    explainSentences: (...args) => requireAi('explainSentences')(...args),
    wordDetail: (...args) => requireAi('wordDetail')(...args),
  };
}

/** Cordis plugin entry. */
export function apply(ctx, config) {
  const settings = resolveConfig(config);

  let dataDir = settings.dataDir;
  try {
    mkdirSync(dataDir, { recursive: true });
  } catch (error) {
    logger.warn('cannot create data directory, falling back to temp dir:', error && error.message);
    dataDir = join(process.env.TMPDIR || '/tmp', 'dsh-english-coach');
    try {
      mkdirSync(dataDir, { recursive: true });
    } catch (fallbackError) {
      logger.warn('cannot create fallback data directory:', fallbackError && fallbackError.message);
    }
  }

  let words;
  try {
    words = loadWords(settings.wordsPath);
  } catch (error) {
    logger.error('failed to load word list:', error && error.message);
    words = loadWords(join(PKG_ROOT, 'data', '__missing__.json'));
  }
  logger.info(`word index loaded: ${words.size} entries (cet4 ${words.counts.cet4} / cet6 ${words.counts.cet6})`);

  const store = createStore(dataDir);
  const wordAudio = createWordAudio({ dir: join(dataDir, 'word-audio'), logger });

  const srs = createSrs();
  const content = createContent(settings.contentDir);
  try {
    const validation = content.validate();
    if (validation && Array.isArray(validation.errors) && validation.errors.length > 0) {
      logger.warn(`content validation issues (${validation.errors.length}):`, validation.errors.slice(0, 5).join(' | '));
    }
  } catch (error) {
    logger.warn('content validation threw:', error && error.message);
  }

  const disposers = [];
  let aiModule = null;
  const getAi = () => aiModule;

  // AI is optional: it appears only after both the llm and default-model
  // services are ready, and the UI degrades gracefully without it.
  const disposeAiInject = ctx.inject(['llm', 'agentDefaultModel'], (aiCtx) => {
    try {
      aiModule = createAi({
        llm: aiCtx.get('llm'),
        agentDefaultModel: aiCtx.get('agentDefaultModel'),
        logger,
      });
      logger.info('AI grading enabled:', aiModule.modelLabel() || 'default model');
    } catch (error) {
      logger.warn('AI setup failed:', error && error.message);
    }
  });
  if (typeof disposeAiInject === 'function') disposers.push(disposeAiInject);
  // The AI facade is read lazily by routes/tools; clear it when the plugin is
  // unloaded so a reload never keeps a stale llm/model reference alive.
  disposers.push(() => { aiModule = null; });

  ctx.inject(['webServer'], (httpCtx) => {
    const webServer = httpCtx.get('webServer');
    if (!webServer) {
      logger.warn('webServer service unavailable; Web UI API disabled');
      return;
    }
    try {
      disposers.push(registerRoutes({
        webServer,
        store,
        words,
        content,
        srs,
        ai: getAi,
        dataDir,
        assetsDir: join(PKG_ROOT, 'data'),
        mediaDir: join(PKG_ROOT, 'data/listening-audio'),
        wordAudio,
        logger,
      }));
    } catch (error) {
      logger.error('route registration failed:', error && error.message);
    }
  });

  ctx.inject(['tools'], (toolCtx) => {
    const tools = toolCtx.get('tools');
    if (!tools) {
      logger.warn('tools service unavailable; agent tools disabled');
      return;
    }
    try {
      disposers.push(registerTools({
        tools,
        store,
        words,
        content,
        srs,
        ai: createAiFacade(getAi),
      }));
    } catch (error) {
      logger.error('tool registration failed:', error && error.message);
    }
  });

  return () => {
    for (const dispose of disposers.splice(0)) {
      try {
        dispose();
      } catch (error) {
        logger.warn('dispose failed:', error && error.message);
      }
    }
    try {
      // 防抖窗口内的最后一次写入不能丢：flush() 会先取消防抖再立即写盘。
      const pending = typeof store.flush === 'function' ? store.flush() : store.save();
      if (pending && typeof pending.catch === 'function') {
        pending.catch((error) => logger.warn('final state save failed:', error && error.message));
      }
    } catch (error) {
      logger.warn('final state save failed:', error && error.message);
    }
  };
}

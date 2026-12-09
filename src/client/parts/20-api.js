// ===== host API client =====
// All learning data lives in the Host half; the Client never trusts cached
// copies for mutations and re-fetches /bootstrap after writes.

class ApiError extends Error {
  constructor(code, message, status) {
    super(message || code || 'request failed');
    this.name = 'ApiError';
    this.code = code || 'REQUEST_FAILED';
    this.status = Number(status) || 0;
  }
}

const API_TIMEOUT_MS = 120000;

async function apiRequest(method, path, body, options) {
  const opts = options || {};
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  // Let callers (useAsync) cancel the request when a view unmounts.
  if (controller && opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  let timedOut = false;
  const timer = controller
    ? window.setTimeout(() => { timedOut = true; controller.abort(); }, opts.timeoutMs || API_TIMEOUT_MS)
    : null;
  try {
    const headers = { accept: 'application/json' };
    let payload;
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const response = await fetch(API_BASE + path, {
      method,
      headers,
      body: payload,
      credentials: 'same-origin',
      signal: controller ? controller.signal : undefined,
    });
    let envelope = null;
    try {
      envelope = await response.json();
    } catch {
      envelope = null;
    }
    if (!response.ok || !envelope || envelope.ok === false) {
      const error = envelope && envelope.error ? envelope.error : {};
      throw new ApiError(
        error.code || (response.ok ? 'BAD_RESPONSE' : `HTTP_${response.status}`),
        error.message || response.statusText || 'request failed',
        response.status,
      );
    }
    return envelope.data;
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw timedOut
        ? new ApiError('TIMEOUT', '请求超时，请稍后重试', 0)
        : new ApiError('ABORTED', '请求已取消', 0);
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError('NETWORK', (error && error.message) || '网络错误', 0);
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

const api = {
  get(path, options) {
    return apiRequest('GET', path, undefined, options);
  },
  post(path, body, options) {
    return apiRequest('POST', path, body === undefined ? {} : body, options);
  },
};

/** Show a friendly message for any thrown API/JS error. */
function describeError(error) {
  if (!error) return L('未知错误', 'Unknown error');
  if (error.code === 'AI_UNAVAILABLE') {
    return L('当前没有可用的 AI 模型，请先在 DSH 里配置默认模型。', 'No AI model is available. Configure a default model in DSH first.');
  }
  if (error.code === 'AI_TIMEOUT') return L('AI 响应超时，请重试。', 'The AI request timed out. Please retry.');
  if (error.code === 'AI_BAD_RESPONSE') return L('AI 返回格式异常，请重试。', 'The AI returned an unexpected format. Please retry.');
  if (error.code === 'TIMEOUT') return L('请求超时，请重试。', 'Request timed out. Please retry.');
  if (error.code === 'NETWORK') return L('无法连接插件后端，请刷新页面重试。', 'Cannot reach the plugin backend. Refresh and try again.');
  return error.message || L('操作失败', 'Operation failed');
}

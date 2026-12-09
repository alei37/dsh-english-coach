// ===== hooks: async loading, polling, timers, toasts =====

/**
 * Load data with an async loader. Re-runs when `deps` change; `reload()` bumps
 * an internal nonce. The loader receives an AbortSignal.
 *
 * Returns { data, error, loading, reload, setData }.
 */
function useAsync(loader, deps, options) {
  const opts = options || {};
  const [state, setState] = React.useState({ data: opts.initial === undefined ? null : opts.initial, error: null, loading: true });
  const [nonce, setNonce] = React.useState(0);
  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loaderRef = React.useRef(loader);
  loaderRef.current = loader;

  React.useEffect(() => {
    let cancelled = false;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    setState((previous) => ({ data: previous.data, error: null, loading: true }));
    Promise.resolve()
      .then(() => loaderRef.current(controller ? controller.signal : undefined))
      .then((data) => {
        if (!cancelled && mountedRef.current) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (cancelled || !mountedRef.current) return;
        // Only real unmount/abort stays silent; a timeout must surface as an
        // error state, otherwise first loads would spin forever.
        if (error && error.name === 'AbortError') return;
        setState({ data: null, error, loading: false });
      });
    return () => {
      cancelled = true;
      if (controller) controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...(deps || []), nonce]);

  const reload = React.useCallback(() => setNonce((value) => value + 1), []);
  const setData = React.useCallback((updater) => {
    setState((previous) => ({
      ...previous,
      data: typeof updater === 'function' ? updater(previous.data) : updater,
    }));
  }, []);
  return { data: state.data, error: state.error, loading: state.loading, reload, setData };
}

/** GET an API path with automatic loading/error state. */
function useApi(path, deps, options) {
  return useAsync((signal) => {
    if (path === null || path === undefined) return Promise.resolve(null);
    const requestOptions = Object.assign({}, options || {});
    if (signal) requestOptions.signal = signal;
    return api.get(path, requestOptions);
  }, [path, ...(deps || [])], options);
}

/** A ticking clock (for countdowns) that only runs while `active` is true. */
function useNow(intervalMs, active) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    if (active === false) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), Math.max(1000, intervalMs || 30000));
    return () => window.clearInterval(timer);
  }, [intervalMs, active]);
  return now;
}

/** Seconds elapsed while `active` is true (0 otherwise); for long AI waits. */
function useElapsed(active) {
  const [seconds, setSeconds] = React.useState(0);
  React.useEffect(() => {
    if (!active) {
      setSeconds(0);
      return undefined;
    }
    const started = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.round((Date.now() - started) / 500) / 2), 500);
    return () => window.clearInterval(timer);
  }, [active]);
  return seconds;
}

/**
 * Countdown/stopwatch in seconds.
 * start() begins from `initialSeconds`; stop() pauses; reset() restores.
 */
function useTimer(initialSeconds) {
  const [seconds, setSeconds] = React.useState(Math.max(0, Number(initialSeconds) || 0));
  const [running, setRunning] = React.useState(false);
  const startedRef = React.useRef(false);
  // 计时以墙钟为准：浏览器在后台标签页会节流 interval，逐秒递减会越走越慢。
  const deadlineRef = React.useRef(0);
  const secondsRef = React.useRef(seconds);
  secondsRef.current = seconds;

  React.useEffect(() => {
    if (!running) return undefined;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining <= 0) setRunning(false);
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [running]);

  const start = React.useCallback((fromSeconds) => {
    const base = typeof fromSeconds === 'number' ? Math.max(0, fromSeconds) : secondsRef.current;
    deadlineRef.current = Date.now() + base * 1000;
    setSeconds(base);
    startedRef.current = true;
    setRunning(true);
  }, []);
  const stop = React.useCallback(() => {
    setSeconds(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
    setRunning(false);
  }, []);
  const reset = React.useCallback((toSeconds) => {
    setRunning(false);
    startedRef.current = false;
    deadlineRef.current = 0;
    setSeconds(Math.max(0, Number(toSeconds) || 0));
  }, []);
  return {
    seconds,
    running,
    started: startedRef.current,
    start,
    stop,
    reset,
    setSeconds,
  };
}

// ---------------------------------------------------------------------------
// Toasts — module-level bus rendered by a single ToastHost
// ---------------------------------------------------------------------------

const toastBus = { listeners: new Set(), nextId: 1 };

function toast(message, kind) {
  const item = { id: toastBus.nextId++, message: String(message || ''), kind: kind || 'info' };
  for (const listener of Array.from(toastBus.listeners)) {
    try {
      listener(item);
    } catch {
      // a broken toast listener must not break the action that raised it
    }
  }
  return item.id;
}

/** Show a success toast for an async action, or describeError on failure. */
async function runAction(action, successMessage) {
  try {
    const result = await action();
    if (successMessage) toast(successMessage, 'success');
    return result;
  } catch (error) {
    toast(describeError(error), 'error');
    return null;
  }
}

function useToasts() {
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    const timers = new Set();
    const listener = (item) => {
      setItems((current) => [...current.slice(-3), item]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setItems((current) => current.filter((entry) => entry.id !== item.id));
      }, item.kind === 'error' ? 5200 : 2600);
      timers.add(timer);
    };
    const dismiss = (id) => {
      setItems((current) => current.filter((entry) => entry.id !== id));
    };
    toastBus.listeners.add(listener);
    toastBus.dismiss = dismiss;
    return () => {
      toastBus.listeners.delete(listener);
      if (toastBus.dismiss === dismiss) delete toastBus.dismiss;
      for (const timer of timers) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);
  return items;
}

/** Dismiss one visible toast (click on it, or programmatically). */
function dismissToast(id) {
  if (toastBus.dismiss) toastBus.dismiss(id);
}

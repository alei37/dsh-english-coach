// ===== on-demand real-exam data =====
// Reading / listening / shadowing payloads are no longer inlined into
// client.js. They are fetched from the Host on first use and kept in memory
// for the rest of the page session; the Host serves them with an ETag.

const REAL_DATA_PATHS = {
  reading: '/data/real-reading',
  listening: '/data/listening-bank',
  answers: '/data/listening-answers',
  overrides: '/data/listening-overrides',
  shadowing: '/data/shadowing',
  shadowingAudio: '/data/shadowing-audio',
};

const REAL_DATA_CACHE = {};
const REAL_DATA_INFLIGHT = {};

/** Test seam: preload a payload without a network round-trip. */
function RealDataSeed(name, value) {
  if (value && typeof value === 'object') REAL_DATA_CACHE[name] = value;
}

function RealDataGet(name) {
  const value = REAL_DATA_CACHE[name];
  return value === undefined ? null : value;
}

function RealDataLoad(name) {
  if (REAL_DATA_CACHE[name] !== undefined) return Promise.resolve(REAL_DATA_CACHE[name]);
  if (REAL_DATA_INFLIGHT[name] !== undefined) return REAL_DATA_INFLIGHT[name];
  const path = REAL_DATA_PATHS[name];
  if (!path) return Promise.reject(new Error('未知数据源：' + String(name)));
  const task = api.get(path)
    .then(function cachePayload(data) {
      if (!data || typeof data !== 'object') throw new Error('数据为空：' + String(name));
      REAL_DATA_CACHE[name] = data;
      return data;
    })
    .finally(function clearInflight() {
      delete REAL_DATA_INFLIGHT[name];
    });
  REAL_DATA_INFLIGHT[name] = task;
  return task;
}

/** Small hook: resolves the payload for `name`, rendering a loading state meanwhile. */
function useRealData(name) {
  const [state, setState] = React.useState(function initial() {
    const data = RealDataGet(name);
    return { data, loading: data === null, error: null };
  });
  React.useEffect(function loadWhenNeeded() {
    if (state.data !== null) return undefined;
    let alive = true;
    setState(function markLoading(previous) {
      return previous.loading ? previous : { data: previous.data, loading: true, error: null };
    });
    RealDataLoad(name)
      .then(function onData(data) { if (alive) setState({ data, loading: false, error: null }); })
      .catch(function onError(error) { if (alive) setState({ data: null, loading: false, error }); });
    return function cleanup() { alive = false; };
  }, [name]);
  return state;
}

/* ───────── AI katmanı: birden çok sağlayıcı, sırayla devreye girer ───────── */
const AI = (() => {
  const inViewer = !!(window.claude && typeof window.claude.use === 'function');
  let sample = null, claudeState = inViewer ? 'bekliyor' : 'yok';
  const ready = inViewer
    ? window.claude.use('sample').then(f => { sample = f; claudeState = f ? 'hazir' : 'yok'; }).catch(() => { claudeState = 'yok'; })
    : Promise.resolve();

  // Anahtarsız (kayıt istemeyen) uç noktalar. Claude görünümü içindeyken dış ağ kapalıdır.
  const PROVIDERS = [
    { id: 'claude', name: 'Claude', claude: true, models: ['claude'], note: 'Bu sayfa Claude’da açıkken, senin hesabınla çalışır. Anahtar gerekmez.' },
    { id: 'llm7', name: 'LLM7', url: 'https://api.llm7.io/v1/chat/completions', headers: { Authorization: 'Bearer unused' }, models: ['codestral-latest', 'gpt-oss', 'default'], note: 'Anonim kullanım, dakikada sınırlı istek.' },
    { id: 'kilo', name: 'Kilo Gateway', url: 'https://api.kilo.ai/api/gateway/chat/completions', headers: {}, models: ['kilo-auto/free', 'openrouter/free'], note: 'Ücretsiz modeller, IP başına saatlik sınır.' },
    { id: 'ovh', name: 'OVHcloud', url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', headers: {}, models: ['Qwen3.5-397B-A17B', 'gpt-oss-120b'], note: 'Anonim: model başına dakikada 2 istek.' },
    { id: 'pollinations', name: 'Pollinations', url: 'https://text.pollinations.ai/openai', headers: {}, models: ['openai-fast'], maxChars: 15000, note: 'Kısa istekler için (16 bin karakter sınırı).' },
    { id: 'blockrun', name: 'BlockRun', url: 'https://blockrun.ai/api/v1/chat/completions', headers: {}, models: ['stepfun/step-5-preview', 'nvidia/nemotron-3-super-120b', 'poolside/laguna-xs-2.1'], note: 'Ücretsiz model listesi.' }
  ];
  const health = {};
  let disabled = {};

  const waitReady = () => Promise.race([ready, new Promise(r => setTimeout(r, 7000))]);
  const usable = p => !disabled[p.id] && (p.claude ? claudeState === 'hazir' : !inViewer);
  function order() {
    const now = Date.now(), list = PROVIDERS.filter(usable);
    const awake = list.filter(p => !(health[p.id] && health[p.id].until > now));
    return awake.length ? awake : list;
  }
  function reason(e) {
    if (e.status === 429 || e.code === 'rate_limited') return 'İstek sınırı doldu';
    if (e.status === 401 || e.status === 403) return 'Anahtarsız erişim reddedildi';
    if (e.status) return 'Servis hatası (' + e.status + ')';
    if (e.name === 'AbortError') return 'Zaman aşımı';
    if (e.code === 'not_granted') return 'İzin verilmedi';
    if (e.code === 'sampling_disabled') return 'Bu hesapta kapalı';
    if (e.empty) return 'Boş yanıt';
    if (e.name === 'TypeError') return 'Tarayıcı erişemedi (ağ ya da CORS)';
    return 'Yanıt alınamadı';
  }
  function penalize(p, e) {
    let ms = 30000;
    if (e.status === 429 || e.code === 'rate_limited') ms = 60000;
    else if (e.status === 401 || e.status === 403) ms = 600000;
    else if (e.name === 'TypeError') ms = 120000;
    if (p.claude && (e.code === 'not_granted' || e.code === 'sampling_disabled')) claudeState = 'kapali';
    health[p.id] = { until: Date.now() + ms, last: reason(e) };
  }

  async function http(p, model, messages, o, withMax) {
    const ctl = new AbortController(), stop = () => ctl.abort();
    if (o.signal) o.signal.addEventListener('abort', stop);

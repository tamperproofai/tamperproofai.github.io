// Only public site events. No third-party script, automatic form capture or session replay.
(() => {
  'use strict';
  const optOut = 'tp:analytics:off';
  const tabKey = 'tp:visit';
  const ttl = 30 * 60 * 1000;
  const signal = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  function disabled() {
    try { return signal() || localStorage.getItem(optOut) === 'yes'; }
    catch { return true; }
  }
  const button = document.querySelector('#analytics-choice');
  if (button) {
    const status = document.querySelector('#analytics-status');
    function update() {
      const off = disabled();
      status.textContent = signal() ? 'Analytics are off because of your browser privacy settings.'
        : off ? 'Website analytics are off in this browser.' : 'Website analytics are on in this browser.';
      button.textContent = off ? 'Allow website analytics' : 'Turn off website analytics';
      button.hidden = signal();
    }
    update();
    button.addEventListener('click', () => {
      try {
        if (disabled()) localStorage.removeItem(optOut);
        else localStorage.setItem(optOut, 'yes');
        sessionStorage.removeItem(tabKey);
        update();
      } catch { status.textContent = 'Your browser blocks storage. Website analytics are off.'; }
    });
    return; // Never measure the privacy page.
  }
  if (location.origin !== 'https://tamperproof.io' || disabled() || navigator.webdriver ||
      !window.crypto?.randomUUID || !window.fetch) return;
  const paths = new Set([
    "/",
    "/product/",
    "/developers/",
    "/research/",
    "/contact/",
    "/ai-model-drm/",
    "/ai-model-ip-protection/",
    "/field-notes/",
    "/field-notes/edge-ai-security/",
    "/field-notes/offline-model-licensing/",
    "/field-notes/tamper-resistance/",
    "/fintech/",
    "/government/",
    "/healthcare/",
    "/investors/",
    "/jetson-model-protection/",
    "/model-encryption/",
    "/model-protection-comparison/",
    "/on-premise-model-protection/",
    "/onnx-model-protection/",
    "/open-weight/",
    "/pytorch-model-protection/",
    "/security/",
    "/tensorrt-engine-protection/",
    "/use-cases.html",
    "/yolo-model-protection/",
    "/white-box-cryptography-for-ai/",
    "/open-weight-ai-safety/"
]);
  const page = location.pathname.replace(/\/index\.html$/, '/');
  if (!paths.has(page)) return;
  const topics = new Set([...paths].map(p => p.split('/').filter(Boolean).pop()).filter(Boolean));
  function topic(url) {
    const key = url.searchParams.get('topic');
    return topics.has(key) ? key : 'general';
  }
  const here = new URL(location.href);
  // Only shared, public labels. Never forward the query, click IDs or free text.
  const sources = new Set(['linkedin', 'github', 'huggingface', 'lesswrong', 'alignmentforum',
    'newsletter', 'conference', 'partner', 'reddit', 'x', 'bluesky']);
  const media = new Set(['social', 'profile', 'community', 'email', 'referral', 'qr', 'docs']);
  const campaigns = new Set([...topics, 'model-protection', 'model-locking', 'seal-sdk',
    'whitepaper', 'safeguard-durability', 'open-weight-safety']);
  function campaign(read) {
    function label(key, allowed) {
      const value = read(key);
      if (typeof value !== 'string' || !/^[a-zA-Z0-9-]{1,48}$/.test(value)) return;
      const normalized = value.toLowerCase();
      if (allowed.has(normalized)) return normalized;
    }
    const source = label('utm_source', sources);
    if (!source) return {};
    return {
      utm_source: source,
      utm_medium: label('utm_medium', media),
      utm_campaign: label('utm_campaign', campaigns)
    };
  }
  const entryTags = campaign(key => {
    const values = here.searchParams.getAll(key);
    return values.length === 1 ? values[0] : undefined;
  });
  function channel() {
    if (!document.referrer) return 'direct_or_unknown';
    try {
      const host = new URL(document.referrer).hostname;
      if (host === location.hostname) return 'internal';
      if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host)) return 'search';
      if (/(^|\.)linkedin\.com$/.test(host)) return 'linkedin';
      if (/(^|\.)(github\.com|huggingface\.co)$/.test(host)) return 'developer';
      if (/(^|\.)(chatgpt\.com|perplexity\.ai|claude\.ai)$/.test(host)) return 'ai_referral';
    } catch {}
    return 'other';
  }
  // No durable user ID. Keep one random visit ID per tab until 30 minutes of inactivity.
  // PostHog session aggregation requires a UUIDv7 whose timestamp starts the visit.
  function visitId(now) {
    const time = now.toString(16).padStart(12, '0');
    const random = crypto.randomUUID();
    return time.slice(0, 8) + '-' + time.slice(8) + '-7' + random.slice(15);
  }
  function visit(isView) {
    const now = Date.now();
    let previous;
    try { previous = JSON.parse(sessionStorage.getItem(tabKey)); } catch {}
    const current = previous && previous.time > now - ttl && previous.time <= now &&
      previous.began <= previous.time && now - previous.began < 86400000 &&
      typeof previous.id === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(previous.id);
    const id = current ? previous.id : visitId(now);
    const began = current ? previous.began : now;
    const start = current && paths.has(previous.start) ? previous.start : page;
    // First touch only. Revalidate stored labels on every read, including clicks.
    const tags = current ? campaign(key => previous.tags?.[key]) : isView ? entryTags : {};
    sessionStorage.setItem(tabKey, JSON.stringify({ id, start, began, time: now, tags }));
    return { id, start, tags };
  }
  function capture(event, extra = {}) {
    if (disabled() || document.prerendering) return;
    try {
      const isView = event === '$pageview';
      const { id, start, tags } = visit(isView);
      const properties = {
        $process_person_profile: false, $geoip_disable: !isView,
        // Project GeoIP transformation emits country only. IP discard is enabled.
        ...(isView ? { geo_scope: 'country' } : {}),
        $session_id: id, $host: location.hostname, $pathname: page,
        $current_url: location.origin + page, landing_page: start,
        channel: channel(), ...tags, ...extra
      };
      // Public ingestion token only. Never send private keys or arbitrary URL/form data.
      const body = JSON.stringify({ api_key: 'phc_rPi5VYkug8gADKVJX2ij3pgtP2VdCkqcPZKk68DUtWZy',
        distinct_id: id, timestamp: new Date().toISOString(), event, properties });
      void fetch('https://us.i.posthog.com/i/v0/e/', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
        headers: { 'Content-Type': 'application/json' }, body
      }).catch(() => {});
    } catch { /* Analytics must never interfere with navigation or form delivery. */ }
  }
  const downloads = new Map([
    ['/downloads/tamperproof-seal-demo-linux-x86_64.tar.gz','linux'],
    ['/downloads/tamperproof-seal-demo-macos-arm64.tar.gz','macos'],
    ['/downloads/seal_runtime.py','python']
  ]);
  const reports = new Map([
    ['/reports/Seal_Whitepaper_2026.pdf','whitepaper'],
    ['/reports/Seal_Datasheet_2026.pdf','datasheet']
  ]);
  function click(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const url = new URL(a.href, here);
    if (url.origin === here.origin && url.pathname === '/security/' && page !== '/security/')
      return capture('evidence_open', { document_kind: 'security' });
    if (url.protocol === 'mailto:') return capture('contact_click', { intent: 'email' });
    if (url.origin !== here.origin) {
      if (['arxiv.org','aclanthology.org','proceedings.neurips.cc','pubmed.ncbi.nlm.nih.gov'].includes(url.hostname))
        capture('evidence_open', { document_kind: 'paper' });
      return;
    }
    if (downloads.has(url.pathname)) capture('sdk_download_click', { platform: downloads.get(url.pathname) });
    else if (reports.has(url.pathname)) capture('evidence_open', { document_kind: reports.get(url.pathname) });
    else if (url.pathname === '/contact/' || url.hash === '#contact') capture('contact_click', {
      intent: page === '/investors/' ? 'investor' : page === '/security/' ? 'security' :
        url.searchParams.get('interest') === 'licensing' ? 'licensing' : 'evaluation',
      topic: topic(url)
    });
  }
  document.addEventListener('click', click, true);
  document.addEventListener('auxclick', click, true);
  document.addEventListener('tp:inquiry', e => {
    const intent = e.detail?.licensing === true ? 'licensing' :
      e.detail?.investor === true ? 'investor' : e.detail?.security === true ? 'security' : 'evaluation';
    capture(e.detail?.accepted === true ? 'inquiry_accepted' : 'inquiry_error', {intent, topic: topic(here)});
  });
  const view = () => capture('$pageview');
  if (document.prerendering) document.addEventListener('prerenderingchange', view, {once: true});
  else view();
})();

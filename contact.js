(() => {
  const form = document.querySelector('#sales-form');
  if (!form) return;
  const params = new URLSearchParams(location.search);
  const licensing = params.get('interest') === 'licensing';
  const inquiry = form.elements.interest;
  const topics = {
    'yolo-model-protection': 'YOLO',
    'tensorrt-engine-protection': 'TensorRT',
    'jetson-model-protection': 'Jetson',
    'ai-model-drm': 'Model DRM',
    'model-protection-comparison': 'Comparison',
    'onnx-model-protection': 'ONNX',
    'pytorch-model-protection': 'PyTorch',
    'ai-model-ip-protection': 'Model IP',
    'on-premise-model-protection': 'On-premises',
    'model-encryption': 'Encryption',
    'white-box-cryptography-for-ai': 'White-box cryptography for AI',
    'offline-model-licensing': 'Offline licence',
    'edge-ai-security': 'Edge AI',
    'open-weight-ai-safety': 'Open-weight AI safety',
    'tamper-resistance': 'Safeguard durability'
  };
  const topic = Object.hasOwn(topics, params.get('topic')) ? topics[params.get('topic')] : '';
  const title = document.querySelector('#cta-title');
  const intro = document.querySelector('.contact-header p');
  const message = form.elements.message;
  const messageLabel = message.closest('label').querySelector('span');
  const format = form.elements.format;
  const prompts = {
    'Executive Pilot': [title.textContent, intro.textContent, messageLabel.textContent, message.placeholder],
    'Enterprise licensing': [
      'How will you distribute the model?',
      'Tell us how many sites or devices need the model and how long they run offline. Leave out private files and customer data.',
      'Deployment plans', 'Where will it run? How many installations do you expect?'
    ],
    'CISO / Security Review': [
      'What do you need to verify?',
      'Describe the access an operator has and the risk you want to assess. Please leave out customer data, model files and credentials.',
      'Security question', 'Which safeguard or security requirement are you reviewing?'
    ],
    'Investor Inquiry': [
      'Interested in the company?',
      'Tell us about your investment focus and what you’d like to know about Tamper Proof AI.',
      'Your question', 'What would you like to discuss?'
    ]
  };
  function syncInquiry() {
    const investor = inquiry.value === 'Investor Inquiry';
    format.disabled = investor;
    format.closest('label').hidden = investor;
    inquiry.closest('label').classList.toggle('sf-full', investor);
    const suffix = topic && !investor ? ' / ' + topic : '';
    form.elements.subject.value = 'Tamper Proof AI | ' + inquiry.value + suffix;
    [title.textContent, intro.textContent, messageLabel.textContent, message.placeholder] = prompts[inquiry.value];
  }
  function setDefaults() {
    if (['ONNX', 'PyTorch'].includes(topic)) form.elements.format.value = topic;
    if (licensing) inquiry.value = 'Enterprise licensing';
    if (params.get('interest') === 'security') inquiry.value = 'CISO / Security Review';
    if (params.get('interest') === 'investor') inquiry.value = 'Investor Inquiry';
    syncInquiry();
  }
  setDefaults();
  inquiry.addEventListener('change', syncInquiry);
  window.addEventListener('pageshow', syncInquiry);
  const submit = form.querySelector('[type=submit]');
  const copy = document.querySelector('#copy-inquiry-btn');
  const status = document.querySelector('#sales-status');
  message.addEventListener('input', () => message.setCustomValidity(''));
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const info = new FormData(form);
      const text = [info.get('subject'), info.get('email'), info.get('company'), info.get('format'), info.get('message')].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = 'Copied. You can paste this into an email to sales@tamperproof.io.';
      } catch {
        status.textContent = 'Copy failed. Please copy your details manually.';
      }
    });
  }
  if (!window.fetch || !window.AbortController) return;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || form.elements.botcheck.checked) return;
    if (!message.value.trim()) {
      message.setCustomValidity('Please include a message.');
      message.reportValidity();
      return;
    }
    syncInquiry();
    const payload = new FormData(form);
    const fields = [...form.querySelectorAll('.sales-grid input, .sales-grid select, .sales-grid textarea')];
    fields.forEach(field => field.disabled = true);
    const licensing = inquiry.value === 'Enterprise licensing';
    const report = accepted => document.dispatchEvent(
      new CustomEvent('tp:inquiry', { detail: { accepted, licensing, investor: inquiry.value === "Investor Inquiry", security: inquiry.value === "CISO / Security Review" } })
    );
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    submit.disabled = true;
    copy.disabled = true;
    status.textContent = 'Sending your inquiry…';
    try {
      const res = await fetch(form.action, {
        method: 'POST', headers: { Accept: 'application/json' },
        body: payload, signal: controller.signal, credentials: 'omit', referrerPolicy: 'origin'
      });
      const data = await res.json();
      if (!res.ok || data.success !== true) throw new Error('Submission unconfirmed');
      report(true);
      form.reset();
      setDefaults();
      status.textContent = 'Thanks. Your inquiry was submitted. We’ll reply to the email you provided.';
    } catch {
      report(false);
      status.textContent = 'We couldn’t confirm delivery. Your details are still here. You can copy them and email ';
      const link = document.createElement('a');
      link.className = 'sales-link';
      link.textContent = 'sales@tamperproof.io';
      link.href = 'mailto:sales@tamperproof.io?subject=' + encodeURIComponent(payload.get('subject'));
      status.append(link, '.');
    } finally {
      clearTimeout(timer);
      fields.forEach(field => field.disabled = false);
      syncInquiry();
      copy.disabled = false;
      submit.disabled = false;
    }
  });
})();

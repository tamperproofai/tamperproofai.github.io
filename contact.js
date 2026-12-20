(() => {
  const form = document.querySelector('#sales-form');
  if (!form) return;
  const params = new URLSearchParams(location.search);
  const licensing = params.get('interest') === 'licensing';
  const subject = licensing ? 'Enterprise licensing' : 'Technical evaluation';
  const topics = {
    'onnx-model-protection': 'ONNX',
    'pytorch-model-protection': 'PyTorch',
    'ai-model-ip-protection': 'Model IP',
    'on-premise-model-protection': 'On-premises',
    'model-encryption': 'Encryption',
    'offline-model-licensing': 'Offline licence',
    'edge-ai-security': 'Edge AI',
    'tamper-resistance': 'Safeguard durability'
  };
  const topic = Object.hasOwn(topics, params.get('topic')) ? topics[params.get('topic')] : '';
  if (['ONNX', 'PyTorch'].includes(topic)) form.elements.format.value = topic;
  form.elements._subject.value = 'Tamper Proof AI | ' + subject + (topic ? ' / ' + topic : '');
  if (licensing) document.querySelector('#cta-title').textContent = 'Discuss enterprise licensing';
  const submit = form.querySelector('[type=submit]');
  const copy = document.querySelector('#copy-inquiry-btn');
  const status = document.querySelector('#sales-status');
  const message = form.elements.message;
  message.addEventListener('input', () => message.setCustomValidity(''));
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const info = new FormData(form);
      const text = [info.get('_subject'), info.get('email'), info.get('company'), info.get('format'), info.get('message')].join('\n');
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
    if (submit.disabled || form.elements._honey.value) return;
    if (!message.value.trim()) {
      message.setCustomValidity('Please describe your deployment.');
      message.reportValidity();
      return;
    }
    const payload = new FormData(form);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    submit.disabled = true;
    status.textContent = 'Sending your inquiry…';
    try {
      const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST', headers: { Accept: 'application/json' },
        body: payload, signal: controller.signal, credentials: 'omit', referrerPolicy: 'origin'
      });
      const data = await res.json();
      if (!res.ok || ![true, 'true'].includes(data.success)) throw new Error('Submission unconfirmed');
      form.reset();
      status.textContent = 'Thanks. Your inquiry was submitted. We’ll reply to the email you provided.';
    } catch {
      status.textContent = 'We couldn’t confirm delivery. Your details are still here. Please try again or email sales@tamperproof.io.';
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
    }
  });
})();

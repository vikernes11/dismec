(() => {
  'use strict';

  // No crea etiquetas ni llama a proveedores de analítica. Solo procesa códigos editoriales.
  const key = 'dismek.origen.v1';
  const preferences = document.querySelector('[data-attribution]');
  const rules = preferences ? JSON.parse(preferences.dataset.attribution) : {};
  const toggles = document.querySelectorAll('[data-measurement]');
  const campaign = new URLSearchParams(location.search);
  let consent = false;
  let source = {};

  function allowed(read) {
    const clean = {};
    for (const [name, codes] of Object.entries(rules)) {
      const value = read(name);
      if (codes.includes(value)) clean[name] = value;
    }
    return clean;
  }

  function setConsent(enabled, previous = {}) {
    consent = enabled;
    toggles.forEach(input => { input.checked = consent; });
    const incoming = allowed(name => campaign.get(name));
    source = consent ? (Object.keys(incoming).length ? incoming : allowed(name => previous[name])) : {};
    try {
      if (consent) sessionStorage.setItem(key, JSON.stringify(source));
      else sessionStorage.removeItem(key);
    } catch {
      // Cuando el navegador impide el almacenamiento, la elección solo dura esta página.
    }
  }

  function track(event, fields = {}) {
    if (!consent) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event, ...fields, ...source});
  }

  const canonical = document.querySelector('link[rel="canonical"]');
  const service = canonical && new URL(canonical.href).pathname.match(/^\/servicios\/([a-z0-9-]+)\.html$/);
  let viewed = false;
  function viewService() {
    if (consent && service && !viewed) {
      viewed = true;
      track('view_service', {service: service[1]});
    }
  }

  function restoreConsent() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(key)); } catch { saved = null; }
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) setConsent(true, saved);
    else setConsent(false);
    viewService();
  }
  if (preferences) {
    preferences.hidden = false;
    restoreConsent();
    toggles.forEach(input => input.addEventListener('change', () => {
      setConsent(input.checked);
      viewService();
    }));
    // Al volver desde otra página con la caché de navegación, respetar la última revocación.
    window.addEventListener('pageshow', event => { if (event.persisted) restoreConsent(); });
  }
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || !consent) return;
    if (anchor.hostname === 'wa.me') track('click_whatsapp');
    else if (anchor.protocol === 'tel:') track('click_phone');
    else if (anchor.protocol === 'mailto:') track('click_email');
    else if (anchor.hasAttribute('download') && anchor.pathname.endsWith('/brochure-dismek-servicios.pdf')) {
      track('download_brochure');
    }
  });

  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const fields = form.elements;
  const status = form.querySelector('[data-form-status]');
  const note = form.querySelector('[data-mode-note]');
  const send = form.querySelector('button[type=submit]');
  const whatsapp = form.querySelector('[data-lead-whatsapp]');
  const defaultLink = whatsapp.href;
  const summary = form.querySelector('[data-summary]');
  let mode = 'checking';
  let started = false;
  let busy = false;
  let requestId;

  function updateChannel() {
    const phone = fields.canal.value !== 'Correo';
    for (const input of [fields.email, fields.telefono]) {
      input.disabled = (input === fields.email) === phone;
      input.required = !input.disabled;
      input.closest('label').hidden = input.disabled;
    }
  }

  function updateService() {
    const option = fields.servicio.selectedOptions[0];
    const target = new URL(defaultLink);
    if (option && option.dataset.slug) {
      target.searchParams.set('text', 'Hola DISMEK, quisiera cotizar el servicio de ' + option.value + '.');
    }
    whatsapp.href = target.href;
  }

  function feedback(message, kind = '') {
    status.textContent = message;
    status.className = 'form-status ' + kind;
    if (kind && !form.matches(':invalid')) status.focus();
  }

  async function request(url, options, timeout) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(url, {
        ...options, mode: 'same-origin', credentials: 'omit', cache: 'no-store',
        redirect: 'error', referrerPolicy: 'no-referrer', signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async function detectMode() {
    // HEAD evita transmitir datos del formulario o provocar 404 de sondeo en GitHub Pages.
    let api = false;
    try {
      const reply = await request('/', {method: 'HEAD'}, 5000);
      api = reply.ok && reply.headers.get('X-Dismek-Leads') === 'v1';
    } catch { /* Si no hay confirmación del servidor, solo se prepara texto local. */ }
    mode = api ? 'api' : 'copy';
    form.dataset.mode = mode;
    send.textContent = api ? 'Enviar solicitud' : 'Copiar solicitud';
    note.hidden = api;
    note.textContent = api ? '' : 'Para contactarnos, copie la solicitud y péguela en WhatsApp o correo. Solo se enviará cuando lo haga desde esa aplicación.';
    form.querySelector('[data-measurement-notice]').hidden = !api || !preferences;
    send.disabled = false;
  }

  async function copyDraft(payload) {
    const labels = {
      nombre: 'Nombre', empresa: 'Empresa', canal: 'Medio de respuesta', email: 'Correo',
      telefono: 'Teléfono', servicio: 'Servicio', descripcion: 'Necesidad', ubicacion: 'Ubicación',
      sector: 'Sector', etapa: 'Etapa', fecha_estimada: 'Fecha objetivo', presupuesto: 'Presupuesto',
    };
    const lines = Object.entries(labels).filter(([name]) => payload[name])
      .map(([name, label]) => label + ': ' + payload[name]);
    const text = ['Hola DISMEK, quisiera solicitar una propuesta técnica.', ...lines,
      'Autorizo el tratamiento de mis datos para atender esta solicitud.'].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      feedback('Texto copiado. Falta pegarlo y enviarlo por WhatsApp o correo.');
    } catch {
      feedback('Seleccione y copie el texto a continuación. Luego péguelo y envíelo por WhatsApp o correo.');
      summary.value = text;
      summary.closest('label').hidden = false;
      summary.focus();
      summary.select();
    }
  }

  function validFields() {
    for (const input of [fields.nombre, fields.descripcion, fields.telefono]) {
      input.setCustomValidity('');
      if (input.disabled) continue;
      const value = input.value.trim();
      const digits = value.replace(/[^0-9]/g, '').length;
      if (input === fields.telefono && (!/^\+?[0-9() -]{7,20}$/.test(value) || digits < 7 || digits > 15)) {
        input.setCustomValidity('Escriba de 7 a 15 dígitos. Puede incluir el indicativo con +.');
      } else if (value.length < input.minLength) {
        input.setCustomValidity('Use al menos ' + input.minLength + ' caracteres.');
      }
    }
    return form.reportValidity() && !fields._honey.value;
  }

  async function submit(payload) {
    // Se conserva la clave al reintentar tras perder la respuesta, hasta que cambie el contenido.
    requestId = requestId || crypto.randomUUID();
    const sentId = requestId;
    const response = await request('/api/leads', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({...payload, request_id: requestId, consentimiento_origen: consent, ...source}),
    }, 15000);
    const result = response.headers.get('content-type')?.includes('application/json')
      ? await response.json().catch(() => null) : null;
    const replay = response.status === 200 && result?.duplicate === true;
    if (!(response.status === 201 || replay) || result?.ok !== true ||
        !Number.isSafeInteger(result.id) || result.id <= 0) {
      const messages = {
        422: 'Revise los datos de contacto, la descripción y la autorización.',
        429: 'Se alcanzó el límite de solicitudes. Espere 15 minutos o contáctenos por otro canal.',
        409: 'Hay una solicitud anterior con datos distintos. Confirme su recepción por otro canal.',
      };
      feedback(messages[response.status] || 'No pudimos confirmar la recepción. Reintente o use WhatsApp o correo.', 'is-error');
      track('form_submit_error', {reason: String(response.status)});
      return;
    }
    if (!replay) {
      track('form_submit_success');
      track('generate_lead');
    }
    feedback('Solicitud registrada por DISMEK. Referencia ' + result.id + '.', 'is-ok');
    if (requestId !== sentId) return;
    form.reset();
    toggles.forEach(input => { input.checked = consent; });
    form.querySelector('details').open = false;
    updateChannel();
    updateService();
    started = false;
    requestId = undefined;
  }

  fields.canal.addEventListener('change', updateChannel);
  fields.servicio.addEventListener('change', updateService);
  form.addEventListener('input', event => {
    requestId = undefined;
    event.target.setCustomValidity('');
    summary.value = '';
    summary.closest('label').hidden = true;
    if (consent && !started && !event.target.hasAttribute('data-measurement')) {
      track('form_start');
      started = true;
    }
  });
  form.addEventListener('invalid', event => {
    const details = event.target.closest('details');
    if (details) details.open = true;
  }, true);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || mode === 'checking') return;
    if (!validFields()) {
      feedback('Revise los campos obligatorios antes de continuar.', 'is-error');
      track('form_submit_error', {reason: 'validation'});
      return;
    }
    busy = true;
    send.disabled = true;
    form.setAttribute('aria-busy', 'true');
    const payload = Object.fromEntries(new FormData(form));
    payload.autorizacion_datos = fields.autorizacion_datos.checked;
    try {
      if (mode === 'copy') await copyDraft(payload);
      else {
        feedback('Registrando la solicitud…');
        await submit(payload);
      }
    } catch {
      feedback('No pudimos confirmar la recepción. Puede reintentar sin modificar los datos o contactarnos por WhatsApp o correo.', 'is-error');
      track('form_submit_error', {reason: 'network'});
    } finally {
      busy = false;
      send.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });

  const requested = campaign.get('servicio');
  const match = Array.from(fields.servicio.options).find(option => option.dataset.slug === requested);
  if (match) match.selected = true;
  updateService();
  updateChannel();
  form.noValidate = true;
  form.hidden = false;
  detectMode();
})();

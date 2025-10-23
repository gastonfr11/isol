// Configuration
const API_BASE_URL = 'http://localhost:4050/api/entities';

// ========================
// Presets para INE (ampliados)
// ========================
const INE_PRESETS = [
  { name: "CURP", description: "Devuelve el código perteneciente al campo CURP. Ej.: 'SACA650818HMCLNN09'." },
  { name: "RFC", description: "Primeros 10 caracteres del CURP (para PF suele coincidir con los 10 primeros del RFC). Si falta, se deriva de CURP." },
  { name: "Nombres", description: "Devuelve solamente el/los nombres de pila de la persona, sin apellidos." },
  { name: "Apellido Paterno", description: "Devuelve el primer apellido de la persona." },
  { name: "Apellido Materno", description: "Devuelve el segundo apellido de la persona (si existe en la credencial)." },
  { name: "Clave de Elector", description: "Devuelve el valor exacto de 'CLAVE DE ELECTOR'." },
  { name: "CIC", description: "Código CIC si aparece en la credencial (frente o dorso)." },
  { name: "OCR", description: "Código OCR impreso en la credencial (generalmente en el dorso)." },
  { name: "Sección", description: "Número de sección electoral." },
  { name: "Año de Registro", description: "Año de registro que aparece en la credencial." },
  { name: "Año de Emisión", description: "Año de emisión (si aparece)." },
  { name: "Vigencia", description: "Año de vigencia (si aparece)." },
  { name: "Sexo", description: "Sexo tal como aparece (H/M) o su equivalente." },
  { name: "Fecha de Nacimiento", description: "Fecha de nacimiento si figura en la credencial." },
  { name: "Domicilio", description: "Domicilio completo en una sola línea si así lo devuelve el extractor." },
  { name: "Calle", description: "Nombre de la calle del domicilio." },
  { name: "Número Exterior", description: "Número exterior del domicilio." },
  { name: "Número Interior", description: "Número interior del domicilio (si aplica)." },
  { name: "Colonia", description: "Colonia o barrio." },
  { name: "Municipio/Alcaldía", description: "Municipio o Alcaldía." },
  { name: "Localidad/Población", description: "Localidad o Población (si aplica)." },
  { name: "Estado", description: "Entidad federativa (p. ej., 'Ciudad de México')." },
  { name: "País", description: "País (devolver 'México' si corresponde o si tu pipeline lo fija)." },
  { name: "Código Postal", description: "CP de 5 dígitos si se logra detectar." }
];

// ========================
// Presets para Comprobante de Domicilio
// ========================
const COMPROBANTEDOMICILIO_PRESETS = [
  { name: "Calle", description: "Nombre de la calle del domicilio." },
  { name: "Número Exterior", description: "Número exterior del domicilio." },
  { name: "Número Interior", description: "Número interior del domicilio (si aplica)." },
  { name: "Colonia", description: "Colonia o barrio." },
  { name: "Población", description: "Población / Localidad." },
  { name: "Estado", description: "Entidad federativa (p. ej., 'Ciudad de México')." },
  { name: "País", description: "País (devolver 'México' si corresponde o si tu pipeline lo fija)." },
  { name: "Código Postal", description: "CP de 5 dígitos si se logra detectar." }
];

// ========================
// Presets para Recibo de Nómina (México)
// ========================
const RECIBONOMINA_PRESETS = [
  { name: "Nombre del empleado", description: "Nombre completo del empleado." },
  { name: "Centro de trabajo", description: "Centro de trabajo (debe iniciar con '24')." },
  { name: "RFC con homoclave", description: "RFC del empleado con homoclave (PF: 13, Moral: 12)." },
  { name: "Clave presupuestal", description: "Clave presupuestal del empleado." },
  { name: "Clave de sueldo", description: "Clave de sueldo del empleado." },
  { name: "Cuota sindical", description: "Cuota sindical del período." },
  { name: "Tipo de empleado", description: "Tipo de empleado (p. ej., Base, Eventual, Honorarios)." },
  { name: "Percepciones", description: "Total de percepciones del período." },
  { name: "Deducciones", description: "Total de deducciones del período." },
  { name: "Líquido", description: "Neto a pagar (Líquido)." }
];

document.addEventListener('DOMContentLoaded', () => {
  // Forms & containers
  const multimodalExtractionForm = document.getElementById('multimodal-extraction-form');
  const multimodalEntitiesContainer = document.getElementById('multimodal-entities-container');
  const addMultimodalEntityBtn = document.getElementById('add-multimodal-entity');

  const resultsSection = document.getElementById('results-section');
  const resultsBody = document.getElementById('results-body');
  const rawJson = document.getElementById('raw-json');
  const toggleJsonBtn = document.getElementById('toggle-json');
  const copyResultsBtn = document.getElementById('copy-results');

  const loadingOverlay = document.getElementById('loading-overlay');
  const imagePreviewContainer = document.getElementById('image-preview-container');

  // State
  let currentFile = null;
  let currentFileURL = null;

  initializeEventListeners();
  initTooltips();

  // ========================
  // Eventos / UI
  // ========================
  function initializeEventListeners() {
    // ---------- Genérico (Multimodal) ----------
    if (addMultimodalEntityBtn) {
      addMultimodalEntityBtn.addEventListener('click', () => addEntityRow(multimodalEntitiesContainer));
    }
    if (multimodalEntitiesContainer) {
      multimodalEntitiesContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-entity')) removeEntityRow(e);
      });
    }
    if (multimodalExtractionForm) {
      multimodalExtractionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitWith(
          'multimodal-extraction-form',
          'multimodal-document',
          multimodalEntitiesContainer,
          'multimodal-model-id',
          postProcessAddressEntities // Split y normalización básica de domicilio
        );
      });
    }

    // ---------- JSON toggle & copy ----------
    if (toggleJsonBtn) {
      toggleJsonBtn.addEventListener('change', () => {
        rawJson.style.display = toggleJsonBtn.checked ? 'block' : 'none';
      });
    }
    if (copyResultsBtn) {
      copyResultsBtn.addEventListener('click', copyResultsToClipboard);
    }

    // ========================
    // INE Tab
    // ========================
    const ineForm = document.getElementById('ine-extraction-form');
    const ineEntitiesContainer = document.getElementById('ine-entities-container');
    const addIneEntityBtn = document.getElementById('add-ine-entity');
    const ineCustomize = document.getElementById('ine-customize');
    const ineTabBtn = document.getElementById('ine-tab');
    let ineInitDone = false;

    if (ineTabBtn) {
      ineTabBtn.addEventListener('shown.bs.tab', () => {
        if (!ineInitDone && ineEntitiesContainer) {
          renderPresetEntities(ineEntitiesContainer, INE_PRESETS, false);
          setEditMode(ineEntitiesContainer, false, addIneEntityBtn);
          ineInitDone = true;
        }
      });
    }
    if (ineCustomize && ineEntitiesContainer && addIneEntityBtn) {
      ineCustomize.addEventListener('change', () => {
        setEditMode(ineEntitiesContainer, ineCustomize.checked, addIneEntityBtn);
      });
    }
    if (addIneEntityBtn && ineEntitiesContainer) {
      addIneEntityBtn.addEventListener('click', () => addEntityRow(ineEntitiesContainer));
    }
    if (ineEntitiesContainer) {
      ineEntitiesContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-entity')) removeEntityRow(e);
      });
    }
    if (ineForm) {
      ineForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitWith('ine-extraction-form', 'ine-document', ineEntitiesContainer, 'ine-model-id', postProcessIneEntities);
      });
    }

    // ========================
    // Comprobante de Domicilio Tab
    // ========================
    const cdForm = document.getElementById('cd-extraction-form');
    const cdEntitiesContainer = document.getElementById('cd-entities-container');
    const addCdEntityBtn = document.getElementById('add-cd-entity');
    const cdCustomize = document.getElementById('cd-customize');
    const cdTabBtn = document.getElementById('cd-tab');
    let cdInitDone = false;

    if (cdTabBtn) {
      cdTabBtn.addEventListener('shown.bs.tab', () => {
        if (!cdInitDone && cdEntitiesContainer) {
          renderPresetEntities(cdEntitiesContainer, COMPROBANTEDOMICILIO_PRESETS, false);
          setEditMode(cdEntitiesContainer, false, addCdEntityBtn);
          cdInitDone = true;
        }
      });
    }
    if (cdCustomize && cdEntitiesContainer && addCdEntityBtn) {
      cdCustomize.addEventListener('change', () => {
        setEditMode(cdEntitiesContainer, cdCustomize.checked, addCdEntityBtn);
      });
    }
    if (addCdEntityBtn && cdEntitiesContainer) {
      addCdEntityBtn.addEventListener('click', () => addEntityRow(cdEntitiesContainer));
    }
    if (cdEntitiesContainer) {
      cdEntitiesContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-entity')) removeEntityRow(e);
      });
    }
    if (cdForm) {
      cdForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitWith('cd-extraction-form', 'cd-document', cdEntitiesContainer, 'cd-model-id', postProcessComprobanteEntities);
      });
    }

    // ========================
    // Recibo de Nómina Tab
    // ========================
    const nomForm = document.getElementById('nomina-extraction-form');
    const nomEntitiesContainer = document.getElementById('nomina-entities-container');
    const addNomEntityBtn = document.getElementById('add-nomina-entity');
    const nomCustomize = document.getElementById('nomina-customize');
    const nomTabBtn = document.getElementById('nomina-tab');
    let nomInitDone = false;

    if (nomTabBtn) {
      nomTabBtn.addEventListener('shown.bs.tab', () => {
        if (!nomInitDone && nomEntitiesContainer) {
          renderPresetEntities(nomEntitiesContainer, RECIBONOMINA_PRESETS, false);
          setEditMode(nomEntitiesContainer, false, addNomEntityBtn);
          nomInitDone = true;
        }
      });
    }
    if (nomCustomize && nomEntitiesContainer && addNomEntityBtn) {
      nomCustomize.addEventListener('change', () => {
        setEditMode(nomEntitiesContainer, nomCustomize.checked, addNomEntityBtn);
      });
    }
    if (addNomEntityBtn && nomEntitiesContainer) {
      addNomEntityBtn.addEventListener('click', () => addEntityRow(nomEntitiesContainer));
    }
    if (nomEntitiesContainer) {
      nomEntitiesContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-entity')) removeEntityRow(e);
      });
    }
    if (nomForm) {
      nomForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitWith('nomina-extraction-form', 'nomina-document', nomEntitiesContainer, 'nomina-model-id', postProcessNominaEntities);
      });
    }
  }

  function initTooltips(root = document) {
    const triggers = [...root.querySelectorAll('[data-bs-toggle="tooltip"]')];
    triggers.forEach(el => new bootstrap.Tooltip(el));
  }

  function syncHelpTitles(container) {
    container.querySelectorAll('.entity-row').forEach(row => {
      const btn = row.querySelector('.help-btn');
      const desc = row.querySelector('.entity-description');
      if (!btn || !desc) return;
      const inst = bootstrap.Tooltip.getInstance(btn);
      if (inst) inst.dispose();
      btn.setAttribute('title', desc.value || '');
      btn.setAttribute('data-bs-original-title', desc.value || '');
      new bootstrap.Tooltip(btn);
    });
  }

  function addEntityRow(container) {
    const entityRow = document.createElement('div');
    entityRow.className = 'entity-row row g-2 mb-2';
    entityRow.innerHTML = `
      <div class="col-md-5">
        <input type="text" class="form-control entity-name" placeholder="Nombre de Entidad" required>
      </div>
      <div class="col-md-6">
        <input type="text" class="form-control entity-description" placeholder="Descripción de Entidad" required>
      </div>
      <div class="col-md-1 d-flex align-items-center justify-content-end">
        <button type="button" class="btn btn-sm btn-outline-danger remove-entity">✕</button>
      </div>
    `;
    container.appendChild(entityRow);
    const newRemoveBtn = entityRow.querySelector('.remove-entity');
    if (newRemoveBtn) newRemoveBtn.addEventListener('click', removeEntityRow);
  }

  function removeEntityRow(event) {
    const container = event.target.closest('.entity-row').parentNode;
    if (container.querySelectorAll('.entity-row').length > 1) {
      event.target.closest('.entity-row').remove();
    } else {
      alert('Se requiere al menos una entidad');
    }
  }

  function collectEntitiesFromContainer(container) {
    const entities = [];
    container.querySelectorAll('.entity-row').forEach(row => {
      const nameInput = row.querySelector('.entity-name');
      const descInput = row.querySelector('.entity-description');
      if (nameInput.value && descInput.value) {
        entities.push({ name: nameInput.value, description: descInput.value });
      }
    });
    return { entities };
  }

  function renderPresetEntities(container, presets, editable) {
    container.innerHTML = "";
    presets.forEach(p => {
      const row = document.createElement('div');
      row.className = 'entity-row row g-2 mb-2';
      row.innerHTML = `
        <div class="col-md-5 d-flex align-items-center gap-2">
          <input type="text" class="form-control entity-name" value="${p.name}" ${editable ? "" : "disabled"}>
          <button type="button" class="btn btn-sm btn-link p-0 text-muted help-btn"
                  data-bs-toggle="tooltip" data-bs-placement="top" title="${p.description}">
            <i class="bi bi-info-circle"></i>
          </button>
        </div>
        <div class="col-md-6">
          <input type="text" class="form-control entity-description ${editable ? "" : "d-none"}"
                 value="${p.description}" ${editable ? "" : "disabled"}>
        </div>
        <div class="col-md-1 d-flex align-items-center justify-content-end">
          <button type="button" class="btn btn-sm btn-outline-danger remove-entity ${editable ? "" : "d-none"}">✕</button>
        </div>
      `;
      container.appendChild(row);
    });
    initTooltips(container);
  }

  function setEditMode(container, enable, addBtn) {
    container.querySelectorAll('.entity-name').forEach(i => i.disabled = !enable);
    container.querySelectorAll('.entity-description').forEach(i => {
      i.disabled = !enable;
      i.classList.toggle('d-none', !enable);
    });
    container.querySelectorAll('.remove-entity').forEach(b => {
      b.classList.toggle('d-none', !enable);
      b.disabled = !enable;
    });
    container.querySelectorAll('.help-btn').forEach(btn => {
      btn.classList.toggle('d-none', enable);
      const inst = bootstrap.Tooltip.getInstance(btn);
      if (enable && inst) inst.hide();
    });
    if (!enable) syncHelpTitles(container);
    if (addBtn) addBtn.disabled = !enable;
  }

  // ========================
  // Submit genérico (INE / Multimodal / CD / Nómina)
  // ========================
  async function submitWith(formId, fileInputId, entitiesContainer, modelInputId, postProcessFn) {
    const formEl = document.getElementById(formId);
    const fileInput = document.getElementById(fileInputId);
    const modelInput = document.getElementById(modelInputId);

    if (!validateForm(formEl)) return;

    const files = Array.from(fileInput.files || []);
    if (files.length === 0) return;

    // UI
    resultsSection.style.display = 'block';
    prepareResultsUIForBatch(files);
    showLoading();

    try {
      const entitiesJson = JSON.stringify(collectEntitiesFromContainer(entitiesContainer));
      const modelId = modelInput?.value?.trim();

      for (const file of files) {
        currentFile = file;

        // Preview
        if (files.length === 1) {
          if (currentFileURL) URL.revokeObjectURL(currentFileURL);
          imagePreviewContainer.innerHTML = '';
          if (file.type.startsWith('image/')) {
            currentFileURL = URL.createObjectURL(file);
            imagePreviewContainer.innerHTML = `<img class="img-fluid" src="${currentFileURL}" alt="Documento" style="max-height:400px;"/>`;
          } else if (file.type === 'application/pdf') {
            currentFileURL = URL.createObjectURL(file);
            imagePreviewContainer.innerHTML = `<object data="${currentFileURL}" type="application/pdf" width="100%" height="400px"></object>`;
          }
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('entities_json', entitiesJson);
        if (modelId) formData.append('model_id', modelId);

        const resp = await fetch(`${API_BASE_URL}/extract-multimodal`, { method: 'POST', body: formData });
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        const payload = await resp.json();

        rawJson.textContent = JSON.stringify(payload, null, 2);

        const entityDataRaw = extractEntityData(payload);
        const pp = typeof postProcessFn === 'function' ? postProcessFn : (x) => x;
        const entityData = pp(entityDataRaw);

        appendResultsForFile(file.name, entityData);
      }

      resultsSection.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      console.error(e);
      alert('Error durante la extracción: ' + e.message);
    } finally {
      hideLoading();
    }
  }

  function validateForm(form) {
    const fileInput = form.querySelector('input[type="file"]');
    if (!fileInput.files.length) {
      alert('Por favor, seleccione un archivo');
      return false;
    }
    const entityNames = form.querySelectorAll('.entity-name');
    const entityDescs = form.querySelectorAll('.entity-description');
    let isValid = false;
    for (let i = 0; i < entityNames.length; i++) {
      if (entityNames[i].value && entityDescs[i].value) { isValid = true; break; }
    }
    if (!isValid) {
      alert('Por favor, defina al menos una entidad con nombre y descripción');
      return false;
    }
    return true;
  }

  // ========================
  // RESULT DISPLAY (fallback genérico)
  // ========================
  function displayResults(data) {
    resultsBody.innerHTML = '';
    if (currentFileURL) URL.revokeObjectURL(currentFileURL);
    imagePreviewContainer.innerHTML = '';

    if (currentFile && currentFile.type.startsWith('image/')) {
      currentFileURL = URL.createObjectURL(currentFile);
      imagePreviewContainer.innerHTML = `<img class="img-fluid" src="${currentFileURL}" alt="Documento original" style="max-height:400px;"/>`;
    } else if (currentFile && currentFile.type === 'application/pdf') {
      currentFileURL = URL.createObjectURL(currentFile);
      imagePreviewContainer.innerHTML = `<object data="${currentFileURL}" type="application/pdf" width="100%" height="400px"></object>`;
    }

    rawJson.textContent = JSON.stringify(data, null, 2);

    let entityData = {};
    if (data?.choices?.[0]?.message?.content) {
      try { entityData = JSON.parse(data.choices[0].message.content); }
      catch { entityData = { "Error": "No se pudo parsear los datos de entidad" }; }
    } else {
      entityData = data;
    }

    entityData = postProcessAddressEntities(entityData);

    for (const [key, value] of Object.entries(entityData)) {
      const row = document.createElement('tr');
      row.innerHTML = `<td>${key}</td><td>${value}</td>`;
      resultsBody.appendChild(row);
    }

    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth' });
  }

  function extractEntityData(payload) {
    if (payload?.choices?.[0]?.message?.content) {
      try { return JSON.parse(payload.choices[0].message.content); }
      catch { return { Error: 'No se pudo parsear los datos de entidad' }; }
    }
    return payload;
  }

  function appendResultsForFile(fileName, entityData) {
    const sep = document.createElement('tr');
    sep.className = 'table-secondary';
    sep.innerHTML = `<td colspan="2">📄 ${fileName}</td>`;
    resultsBody.appendChild(sep);

    for (const [k, v] of Object.entries(entityData || {})) {
      const row = document.createElement('tr');
      row.innerHTML = `<td>${k}</td><td>${v}</td>`;
      resultsBody.appendChild(row);
    }
  }

  function prepareResultsUIForBatch(files) {
    resultsBody.innerHTML = '';
    imagePreviewContainer.innerHTML = '';
    if (files.length === 1) return;
    imagePreviewContainer.innerHTML = `<div class="text-muted py-4">Se procesarán ${files.length} documentos…</div>`;
  }

  function copyResultsToClipboard() {
    let resultsText = '';
    document.querySelectorAll('#results-body tr').forEach(row => {
      const columns = row.querySelectorAll('td');
      if (columns.length === 2) {
        resultsText += `${columns[0].textContent}: ${columns[1].textContent}\n`;
      }
    });
    navigator.clipboard.writeText(resultsText)
      .then(() => {
        const originalText = copyResultsBtn.textContent;
        copyResultsBtn.textContent = '¡Copiado!';
        setTimeout(() => { copyResultsBtn.textContent = originalText; }, 2000);
      })
      .catch(err => {
        console.error('Error al copiar: ', err);
        alert('No se pudo copiar los resultados al portapapeles');
      });
  }

  function showLoading() { loadingOverlay.style.display = 'flex'; }
  function hideLoading() { loadingOverlay.style.display = 'none'; }

  // ========================
  // Utilidades comunes
  // ========================
  const CURP_REGEX = /^[A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/;
  const RFC_REGEX = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i;

  function cleanText(v) {
    if (v == null) return '';
    return String(v).replace(/\s+/g, ' ').trim();
  }
  function normalizeUpper(v) { return cleanText(v).toUpperCase(); }
  function normalizeTitleCase(v) {
    const s = cleanText(v).toLowerCase();
    return s.replace(/\b([a-záéíóúñü])([a-záéíóúñü]*)/g, (m, a, b) => a.toUpperCase() + b);
  }
  function normalizeCURP(curp) { return normalizeUpper(curp).replace(/[^A-Z0-9]/g, ''); }
  function isValidCURP(curp) { return CURP_REGEX.test(normalizeCURP(curp)); }
  function deriveRFC10FromCURP(curp) {
    const s = normalizeCURP(curp);
    return s.length >= 10 ? s.slice(0, 10) : '';
  }
  function getVal(entityData, aliases) {
    for (const k of aliases) {
      if (entityData[k] != null && String(entityData[k]).trim() !== '') return entityData[k];
    }
    return '';
  }

  // Conversión de importes
  function moneyToNumber(v) {
    if (v == null) return NaN;
    let s = String(v);
    const negParen = /\(.*\)/.test(s);
    s = s.replace(/[^\d.,-]/g, ''); // deja dígitos, coma, punto, guion
    // si hay solo comas y no puntos, usar coma como decimal
    if (!s.includes('.') && (s.match(/,/g) || []).length >= 1) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
    let n = parseFloat(s);
    if (isNaN(n)) return NaN;
    if (negParen) n = -n;
    return n;
  }
  function moneyToFixedString(v) {
    const n = typeof v === 'number' ? v : moneyToNumber(v);
    if (isNaN(n)) return cleanText(v);
    return n.toFixed(2);
  }

  // Heurística para partir "Domicilio" completo
  function splitAddressIfNeeded(entityData, opts = {}) {
    const out = { ...entityData };
    const full = cleanText(getVal(entityData, ['Domicilio', 'DOMICILIO', 'Direccion', 'Dirección', 'Address']));
    if (!full) return out;

    const cpMatch = full.match(/\b(?!0{5})\d{5}\b/);
    if (!out['Código Postal'] && cpMatch) out['Código Postal'] = cpMatch[0];

    const parts = full.split(',').map(p => cleanText(p));

    if (parts.length >= 1 && !out['Calle']) {
      const calle = parts[0];
      const numExtMatch = calle.match(/\b(\d+[A-Z\-]*)\b/);
      if (!out['Número Exterior'] && numExtMatch) out['Número Exterior'] = numExtMatch[1];
      out['Calle'] = cleanText(calle.replace(/No\.?|N°|NUM\.?/gi, '').replace(numExtMatch ? numExtMatch[1] : '', ''));
    }
    if (parts.length >= 2 && !out['Colonia']) out['Colonia'] = parts[1];
    if (parts.length >= 3) {
      if (!out['Municipio/Alcaldía']) out['Municipio/Alcaldía'] = parts[2];
      if (!out['Población']) out['Población'] = parts[2];
      if (!out['Localidad/Población']) out['Localidad/Población'] = parts[2];
    }
    if (parts.length >= 4 && !out['Estado']) out['Estado'] = parts[3];
    if (!out['País']) out['País'] = opts.defaultCountry || 'México';

    return out;
  }

  // ========================
  // Post-proceso INE
  // ========================
  function postProcessIneEntities(entityDataRaw) {
    let data = {};
    for (const [k, v] of Object.entries(entityDataRaw || {})) {
      if (v == null) continue;
      data[k] = typeof v === 'string' ? cleanText(v) : v;
    }

    let canonical = {
      'CURP': normalizeCURP(getVal(data, ['CURP'])),
      'RFC': cleanText(getVal(data, ['RFC'])),
      'Nombres': normalizeTitleCase(getVal(data, ['Nombres', 'Nombre', 'NOMBRE(S)'])),
      'Apellido Paterno': normalizeTitleCase(getVal(data, ['Apellido Paterno', 'Primer Apellido', 'APELLIDO PATERNO'])),
      'Apellido Materno': normalizeTitleCase(getVal(data, ['Apellido Materno', 'Segundo Apellido', 'APELLIDO MATERNO'])),
      'Clave de Elector': normalizeUpper(getVal(data, ['Clave de Elector', 'CLAVE DE ELECTOR', 'Clave Elector'])),
      'CIC': normalizeUpper(getVal(data, ['CIC'])),
      'OCR': normalizeUpper(getVal(data, ['OCR'])),
      'Sección': cleanText(getVal(data, ['Sección', 'SECCION', 'SECCIÓN'])),
      'Año de Registro': cleanText(getVal(data, ['Año de Registro', 'AÑO DE REGISTRO'])),
      'Emisión': cleanText(getVal(data, ['Emisión', 'EMISION'])),
      'Vigencia': cleanText(getVal(data, ['Vigencia', 'VIGENCIA'])),
      'Sexo': normalizeUpper(getVal(data, ['Sexo', 'SEXO'])),
      'Fecha de Nacimiento': cleanText(getVal(data, ['Fecha de Nacimiento', 'FECHA DE NACIMIENTO'])),
      'Domicilio': cleanText(getVal(data, ['Domicilio', 'DOMICILIO', 'Direccion', 'Dirección'])),
      'Calle': cleanText(getVal(data, ['Calle'])),
      'Número Exterior': cleanText(getVal(data, ['Número Exterior', 'Num Ext', 'Num. Ext', 'No Exterior'])),
      'Número Interior': cleanText(getVal(data, ['Número Interior', 'Num Int', 'Num. Int', 'No Interior'])),
      'Colonia': cleanText(getVal(data, ['Colonia', 'Barrio'])),
      'Municipio/Alcaldía': cleanText(getVal(data, ['Municipio/Alcaldía', 'Municipio', 'Alcaldía'])),
      'Localidad/Población': cleanText(getVal(data, ['Localidad/Población', 'Localidad', 'Población'])),
      'Estado': cleanText(getVal(data, ['Estado', 'Entidad Federativa'])),
      'País': cleanText(getVal(data, ['País'])),
      'Código Postal': cleanText(getVal(data, ['Código Postal', 'CP']))
    };

    if (!canonical['RFC'] && canonical['CURP'] && isValidCURP(canonical['CURP'])) {
      canonical['RFC'] = deriveRFC10FromCURP(canonical['CURP']);
    }

    ['CURP', 'RFC', 'Clave de Elector', 'CIC', 'OCR', 'Sexo', 'Estado', 'País'].forEach(k => {
      if (canonical[k]) canonical[k] = normalizeUpper(canonical[k]);
    });

    canonical = splitAddressIfNeeded(canonical);

    const pruned = {};
    for (const [k, v] of Object.entries(canonical)) {
      if (v != null && String(v).trim() !== '') pruned[k] = v;
    }
    return pruned;
  }

  // ========================
  // Post-proceso Dirección (genérico) + Comprobante
  // ========================
  function postProcessAddressEntities(entityDataRaw) {
    let data = {};
    for (const [k, v] of Object.entries(entityDataRaw || {})) {
      if (v == null) continue;
      data[k] = typeof v === 'string' ? cleanText(v) : v;
    }

    let canonical = {
      'Domicilio': cleanText(getVal(data, ['Domicilio', 'DOMICILIO', 'Direccion', 'Dirección', 'Address'])),
      'Calle': cleanText(getVal(data, ['Calle', 'Street'])),
      'Número Exterior': cleanText(getVal(data, ['Número Exterior', 'Num Ext', 'Num. Ext', 'No Exterior', 'Exterior', 'Ext.'])),
      'Número Interior': cleanText(getVal(data, ['Número Interior', 'Num Int', 'Num. Int', 'No Interior', 'Interior', 'Int.'])),
      'Colonia': cleanText(getVal(data, ['Colonia', 'Barrio', 'Subdivision'])),
      'Población': cleanText(getVal(data, ['Población', 'Localidad', 'Localidad/Población', 'Municipio', 'Alcaldía', 'Municipio/Alcaldía'])),
      'Estado': cleanText(getVal(data, ['Estado', 'Entidad Federativa', 'State'])),
      'País': cleanText(getVal(data, ['País', 'Country'])),
      'Código Postal': cleanText(getVal(data, ['Código Postal', 'CP', 'Postal Code', 'ZIP']))
    };

    canonical = splitAddressIfNeeded(canonical, { defaultCountry: 'México' });

    const pruned = {};
    for (const [k, v] of Object.entries(canonical)) {
      if (v != null && String(v).trim() !== '') pruned[k] = v;
    }
    return pruned;
  }

  function postProcessComprobanteEntities(entityDataRaw) {
    const all = postProcessAddressEntities(entityDataRaw);
    const allow = new Set(['Calle', 'Número Exterior', 'Número Interior', 'Colonia', 'Población', 'Estado', 'País', 'Código Postal']);
    const out = {};
    for (const [k, v] of Object.entries(all)) if (allow.has(k)) out[k] = v;
    return out;
  }

  // ========================
  // Post-proceso Recibo de Nómina (México)
  // ========================
  function postProcessNominaEntities(entityDataRaw) {
    // Limpieza base
    let data = {};
    for (const [k, v] of Object.entries(entityDataRaw || {})) {
      if (v == null) continue;
      data[k] = typeof v === 'string' ? cleanText(v) : v;
    }

    // Mapeo con aliases frecuentes en recibos
    let canonical = {
      'Nombre del empleado': normalizeTitleCase(getVal(data, [
        'Nombre del empleado','Empleado','Nombre del Empleado','Nombre','Trabajador','Colaborador'
      ])),
      'Centro de trabajo': cleanText(getVal(data, [
        'Centro de trabajo','Centro Trabajo','Centro','Centro laboral'
      ])),
      'RFC con homoclave': normalizeUpper(getVal(data, [
        'RFC con homoclave','RFC','RFC Empleado','RFC del empleado'
      ]).replace?.(/[^A-Z0-9Ñ&]/gi,'')),
      'Clave presupuestal': cleanText(getVal(data, [
        'Clave presupuestal','Cve presupuestal','Clave Presupuestal'
      ])),
      'Clave de sueldo': cleanText(getVal(data, [
        'Clave de sueldo','Clave Sueldo','Cve Sueldo'
      ])),
      'Cuota sindical': moneyToFixedString(getVal(data, [
        'Cuota sindical','Cuota Sindical','Sindical'
      ])),
      'Tipo de empleado': normalizeTitleCase(getVal(data, [
        'Tipo de empleado','Tipo Empleado','Tipo'
      ])),
      'Percepciones': moneyToFixedString(getVal(data, [
        'Percepciones','Total Percepciones','Percepciones Totales','Percepciones Gravadas y Exentas'
      ])),
      'Deducciones': moneyToFixedString(getVal(data, [
        'Deducciones','Total Deducciones','Deducciones Totales'
      ])),
      'Líquido': moneyToFixedString(getVal(data, [
        'Líquido','Liquido','Neto','Neto a pagar','Pago Neto','Neto a Pagar'
      ]))
    };

    // Validación RFC (PF 13 / Moral 12)
    if (canonical['RFC con homoclave']) {
      const rfc = canonical['RFC con homoclave'];
      canonical['RFC con homoclave (válido)'] = RFC_REGEX.test(rfc) ? 'SÍ' : 'NO';
    }

    // Normalizar / validar "Centro de trabajo" que debe iniciar con 24
    if (canonical['Centro de trabajo']) {
      const digits = canonical['Centro de trabajo'].replace(/\D+/g,'');
      let chosen = digits;
      if (!/^24/.test(digits)) {
        const cand = (digits.match(/24\d+/) || [])[0];
        if (cand) chosen = cand;
      }
      canonical['Centro de trabajo'] = chosen || canonical['Centro de trabajo'];
      canonical['Centro de trabajo (inicia 24)'] = /^24/.test(canonical['Centro de trabajo']) ? 'SÍ' : 'NO';
    }

    // Si falta Líquido, calcularlo = Percepciones - Deducciones
    const pNum = moneyToNumber(canonical['Percepciones']);
    const dNum = moneyToNumber(canonical['Deducciones']);
    const lNum = moneyToNumber(canonical['Líquido']);
    if (isNaN(lNum) && !isNaN(pNum) && !isNaN(dNum)) {
      canonical['Líquido (calculado)'] = (pNum - dNum).toFixed(2);
    } else if (!isNaN(lNum) && !isNaN(pNum) && !isNaN(dNum)) {
      const calc = (pNum - dNum);
      const ok = Math.abs(calc - lNum) < 0.01;
      canonical['Líquido (verificación)'] = ok ? 'OK' : `≠ ${calc.toFixed(2)}`;
    }

    // Limpieza final (remover vacíos)
    const pruned = {};
    for (const [k, v] of Object.entries(canonical)) {
      if (v != null && String(v).trim() !== '') pruned[k] = v;
    }
    return pruned;
  }
});

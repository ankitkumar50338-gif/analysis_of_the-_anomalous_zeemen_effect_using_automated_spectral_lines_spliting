/**
 * Main Application Controller for Virtual Physics Lab:
 * Analysis of Anomalous Zeeman Effect using Automated Spectra Lines
 */
(function () {
  'use strict';

  const state = {
    sourceId: 'Na_D1',
    lampOn: true,
    currentA: 2.5,
    polarizerEnabled: false,
    polarizerDeg: 0,
    observationMode: 'transverse',
    autoDetect: true,
    darkroom: true,
    showFieldLines: true
  };

  let records = [];
  let nextId = 1;
  let selectedRecordId = null;
  let currentSpectrum = null;
  let toastTimer = null;

  // DOM References
  const el = {
    labContainer: document.getElementById('lab3d-container'),
    tooltip: document.getElementById('lab-tooltip'),
    tooltipTitle: document.getElementById('tooltip-title'),
    tooltipDesc: document.getElementById('tooltip-desc'),

    chkLamp: document.getElementById('chk-lamp'),
    selSource: document.getElementById('sel-source'),
    rngCurrent: document.getElementById('rng-current'),
    valCurrent: document.getElementById('val-current'),
    valBfield: document.getElementById('val-bfield'),
    selObs: document.getElementById('sel-obs'),
    chkPolarizer: document.getElementById('chk-polarizer'),
    rngPolarizer: document.getElementById('rng-polarizer'),
    valPol: document.getElementById('val-pol'),
    chkAutoPeaks: document.getElementById('chk-autopeaks'),

    btnDarkroom: document.getElementById('btn-darkroom'),
    btnFieldLines: document.getElementById('btn-fieldlines'),
    btnGuide: document.getElementById('btn-guide'),
    guideModal: document.getElementById('guide-modal'),
    guideClose: document.getElementById('guide-close'),

    liveCanvas: document.getElementById('live-spectrum-canvas'),
    teleB: document.getElementById('tele-b'),
    telePeaks: document.getElementById('tele-peaks'),
    teleShift: document.getElementById('tele-shift'),
    teleEm: document.getElementById('tele-em'),

    btnView: document.getElementById('btn-view'),
    btnAdd: document.getElementById('btn-add'),
    btnReset: document.getElementById('btn-reset'),
    btnPrint: document.getElementById('btn-print'),

    resultCount: document.getElementById('result-count'),
    summaryEmBadge: document.getElementById('summary-em-badge'),
    resultsTbody: document.getElementById('results-tbody'),

    digitalModal: document.getElementById('digital-modal'),
    modalBtnAdd: document.getElementById('modal-btn-add'),
    modalBtnReset: document.getElementById('modal-btn-reset'),
    modalBtnPrint: document.getElementById('modal-btn-print'),
    modalBtnClose: document.getElementById('modal-btn-close'),
    multiCanvas: document.getElementById('multi-spectra-canvas'),
    regressionCanvas: document.getElementById('regression-canvas'),
    energyCanvas: document.getElementById('energy-canvas'),
    modalResultsTbody: document.getElementById('modal-results-tbody'),

    statCount: document.getElementById('stat-count'),
    statSlope: document.getElementById('stat-slope'),
    statEm: document.getElementById('stat-em'),
    statMub: document.getElementById('stat-mub'),
    statErr: document.getElementById('stat-err'),

    toast: document.getElementById('toast')
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2600);
  }

  // Initialize 3D Lab Room
  const lab3d = new window.ZeemanLab3D(el.labContainer, {
    onHover: (info, px, py) => {
      if (!info) {
        el.tooltip.classList.add('hidden');
        return;
      }
      el.tooltipTitle.textContent = info.name;
      el.tooltipDesc.textContent = info.desc;
      el.tooltip.style.left = `${Math.min(px + 14, el.labContainer.clientWidth - 250)}px`;
      el.tooltip.style.top = `${Math.max(12, py - 12)}px`;
      el.tooltip.classList.remove('hidden');
    },
    onOpenDigitalScreen: () => {
      openDigitalModal();
    }
  });

  function updateSimulation() {
    currentSpectrum = window.ZeemanPhysics.computeSpectrum(state);

    // Sync UI Labels
    el.valCurrent.textContent = `${state.currentA.toFixed(2)} A`;
    el.valBfield.textContent = `${currentSpectrum.B.toFixed(3)} T`;
    el.valPol.textContent = state.polarizerEnabled ? `${state.polarizerDeg}°` : 'OFF';
    el.rngPolarizer.disabled = !state.polarizerEnabled || state.observationMode === 'longitudinal';

    const switchPill = document.querySelector('.switch-pill');
    switchPill.textContent = state.lampOn ? 'Lamp ON' : 'Lamp OFF';
    switchPill.style.color = state.lampOn ? '#22c55e' : '#ef4444';

    // Telemetry
    el.teleB.textContent = `${currentSpectrum.B.toFixed(3)} T`;
    el.telePeaks.textContent = `${currentSpectrum.detectedPeaks.length}`;
    el.teleShift.textContent = `${currentSpectrum.maxAbsShiftCm.toFixed(3)} cm⁻¹`;
    el.teleEm.textContent = currentSpectrum.eOverM
      ? `${(currentSpectrum.eOverM / 1e11).toFixed(3)}×10¹¹`
      : '—';

    // Update 3D Lab & Live Canvas
    lab3d.updateState(state, currentSpectrum);
    window.ZeemanDigitalScreen.drawLiveSpectrum(el.liveCanvas, currentSpectrum, {
      autoDetect: state.autoDetect
    });

    if (!el.digitalModal.classList.contains('hidden')) {
      renderModalContent();
    }
  }

  function addResultRecord() {
    if (!state.lampOn) {
      showToast('Turn ON the Spectral Discharge Lamp before adding a reading.');
      return;
    }
    const spec = currentSpectrum;
    const polLabel = state.observationMode === 'longitudinal'
      ? 'Long. ∥B'
      : (state.polarizerEnabled ? `Pol ${state.polarizerDeg}°` : 'Unpol');

    const record = {
      id: nextId++,
      sourceId: spec.source.id,
      sourceName: spec.source.name,
      sourceShort: spec.source.shortName,
      wavelengthNm: spec.source.wavelengthNm,
      g2: spec.source.g2,
      g1: spec.source.g1,
      colorHex: spec.source.colorHex,
      rgb: spec.source.rgb,
      currentA: state.currentA,
      B: spec.B,
      polLabel,
      peakCount: spec.detectedPeaks.length,
      maxShiftCm: spec.maxAbsShiftCm,
      maxShiftPm: spec.maxAbsShiftPm,
      lorentzExpCm: spec.experimentalLorentzCm,
      eOverM: spec.eOverM,
      muB: spec.muB,
      peaks: spec.detectedPeaks.map((p) => ({ ...p }))
    };

    records.push(record);
    selectedRecordId = record.id;
    renderResultsTables();
    if (!el.digitalModal.classList.contains('hidden')) {
      renderModalContent();
    }
    showToast(`Added Reading #${record.id}: ${record.sourceShort} at B = ${record.B.toFixed(3)} T`);
  }

  function deleteRecord(id) {
    records = records.filter((r) => r.id !== id);
    if (selectedRecordId === id) {
      selectedRecordId = records.length ? records[records.length - 1].id : null;
    }
    renderResultsTables();
    if (!el.digitalModal.classList.contains('hidden')) {
      renderModalContent();
    }
  }

  function renderResultsTables() {
    const analysis = window.ZeemanPhysics.analyzeMultipleResults(records);
    el.resultCount.textContent = `${records.length}`;
    el.summaryEmBadge.textContent = analysis.eOverM
      ? `Mean e/m: ${(analysis.eOverM / 1e11).toFixed(3)}×10¹¹ (${analysis.errorPct.toFixed(2)}% err)`
      : 'Mean e/m: —';

    if (records.length === 0) {
      el.resultsTbody.innerHTML = `<tr class="empty-row"><td colspan="9">Click <strong>+ Add</strong> to capture readings at different currents or sources.</td></tr>`;
      return;
    }

    el.resultsTbody.innerHTML = '';
    records.forEach((r) => {
      const tr = document.createElement('tr');
      if (r.id === selectedRecordId) tr.classList.add('selected-row');
      tr.innerHTML = `
        <td>#${r.id}</td>
        <td><span style="color:${r.colorHex}">●</span> ${r.sourceShort.split('(')[0].trim()}</td>
        <td>${r.currentA.toFixed(2)}</td>
        <td>${r.B.toFixed(3)}</td>
        <td>${r.polLabel}</td>
        <td>${r.peakCount}</td>
        <td>${r.maxShiftCm.toFixed(3)}</td>
        <td>${r.eOverM ? (r.eOverM / 1e11).toFixed(3) : '—'}</td>
        <td><button class="del-row-btn" title="Remove row">✕</button></td>
      `;
      tr.addEventListener('click', (evt) => {
        if (evt.target.classList.contains('del-row-btn')) {
          evt.stopPropagation();
          deleteRecord(r.id);
          return;
        }
        selectedRecordId = r.id;
        renderResultsTables();
        if (!el.digitalModal.classList.contains('hidden')) {
          renderModalContent();
        }
      });
      el.resultsTbody.appendChild(tr);
    });
  }

  function renderModalContent() {
    const analysis = window.ZeemanPhysics.analyzeMultipleResults(records);
    window.ZeemanDigitalScreen.drawMultiResultSpectra(el.multiCanvas, records, selectedRecordId, false);
    window.ZeemanDigitalScreen.drawCalibrationRegressionPlot(el.regressionCanvas, records, analysis, false);
    window.ZeemanDigitalScreen.drawEnergyLevelDiagram(el.energyCanvas, currentSpectrum);

    el.statCount.textContent = `${analysis.validCount} / ${analysis.count}`;
    el.statSlope.textContent = analysis.slopeCmPerT ? `${analysis.slopeCmPerT.toFixed(4)} cm⁻¹/T` : '—';
    el.statEm.textContent = analysis.eOverM ? `${(analysis.eOverM / 1e11).toFixed(4)} × 10¹¹ C/kg` : '—';
    el.statMub.textContent = analysis.muB ? `${(analysis.muB * 1e24).toFixed(4)} × 10⁻²⁴ J/T` : '—';
    el.statErr.textContent = analysis.errorPct !== null ? `${analysis.errorPct.toFixed(2)}%` : '—';

    el.modalResultsTbody.innerHTML = '';
    if (records.length === 0) {
      el.modalResultsTbody.innerHTML = `<tr class="empty-row"><td colspan="9">No captured results yet. Click <strong>+ Add Current</strong> above.</td></tr>`;
      return;
    }

    records.forEach((r) => {
      const tr = document.createElement('tr');
      if (r.id === selectedRecordId) tr.classList.add('selected-row');
      tr.innerHTML = `
        <td>#${r.id}</td>
        <td><span style="color:${r.colorHex}">●</span> ${r.sourceShort}</td>
        <td>${r.currentA.toFixed(2)}</td>
        <td>${r.B.toFixed(3)}</td>
        <td>${r.polLabel}</td>
        <td>${r.peakCount}</td>
        <td>${r.maxShiftCm.toFixed(4)}</td>
        <td>${r.maxShiftPm.toFixed(2)}</td>
        <td>${r.eOverM ? (r.eOverM / 1e11).toFixed(3) + '×10¹¹' : '—'}</td>
      `;
      tr.addEventListener('click', () => {
        selectedRecordId = r.id;
        renderModalContent();
        renderResultsTables();
      });
      el.modalResultsTbody.appendChild(tr);
    });
  }

  function openDigitalModal() {
    el.digitalModal.classList.remove('hidden');
    requestAnimationFrame(() => renderModalContent());
  }

  function closeDigitalModal() {
    el.digitalModal.classList.add('hidden');
  }

  function resetAll() {
    state.sourceId = 'Na_D1';
    state.lampOn = true;
    state.currentA = 2.5;
    state.polarizerEnabled = false;
    state.polarizerDeg = 0;
    state.observationMode = 'transverse';
    state.autoDetect = true;

    el.selSource.value = state.sourceId;
    el.chkLamp.checked = state.lampOn;
    el.rngCurrent.value = state.currentA;
    el.chkPolarizer.checked = state.polarizerEnabled;
    el.rngPolarizer.value = state.polarizerDeg;
    el.selObs.value = state.observationMode;
    el.chkAutoPeaks.checked = state.autoDetect;

    records = [];
    nextId = 1;
    selectedRecordId = null;

    renderResultsTables();
    updateSimulation();
    lab3d.setCameraPreset('overview');
    showToast('Apparatus and captured results have been reset.');
  }

  function printReport() {
    if (records.length === 0) {
      addResultRecord();
    }
    const analysis = window.ZeemanPhysics.analyzeMultipleResults(records);

    document.getElementById('print-date').textContent = new Date().toLocaleString();
    document.getElementById('print-count').textContent = `${records.length}`;
    document.getElementById('print-em').textContent = analysis.eOverM
      ? `${(analysis.eOverM / 1e11).toFixed(4)} × 10¹¹ C/kg`
      : '—';
    document.getElementById('print-mub').textContent = analysis.muB
      ? `${(analysis.muB * 1e24).toFixed(4)} × 10⁻²⁴ J/T`
      : '—';
    document.getElementById('print-err').textContent = analysis.errorPct !== null
      ? `${analysis.errorPct.toFixed(2)}%`
      : '—';

    const printTbody = document.getElementById('print-tbody');
    printTbody.innerHTML = '';
    records.forEach((r) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#${r.id}</td>
        <td>${r.sourceShort}</td>
        <td>${r.g2.toFixed(2)} / ${r.g1.toFixed(2)}</td>
        <td>${r.currentA.toFixed(2)}</td>
        <td>${r.B.toFixed(3)}</td>
        <td>${r.polLabel}</td>
        <td>${r.peakCount}</td>
        <td>${r.maxShiftCm.toFixed(4)}</td>
        <td>${r.maxShiftPm.toFixed(2)}</td>
        <td>${r.eOverM ? (r.eOverM / 1e11).toFixed(3) + '×10¹¹' : '—'}</td>
      `;
      printTbody.appendChild(tr);
    });

    // Generate clean light-mode print images
    const offMulti = document.createElement('canvas');
    offMulti.width = 620;
    offMulti.height = Math.max(200, records.length * 42 + 24);
    window.ZeemanDigitalScreen.drawMultiResultSpectra(offMulti, records, null, true);
    document.getElementById('print-img-multi').src = offMulti.toDataURL('image/png');

    const offReg = document.createElement('canvas');
    offReg.width = 520;
    offReg.height = 240;
    window.ZeemanDigitalScreen.drawCalibrationRegressionPlot(offReg, records, analysis, true);
    document.getElementById('print-img-reg').src = offReg.toDataURL('image/png');

    setTimeout(() => {
      window.print();
    }, 80);
  }

  // Event Bindings
  el.chkLamp.addEventListener('change', (e) => {
    state.lampOn = e.target.checked;
    updateSimulation();
  });

  el.selSource.addEventListener('change', (e) => {
    state.sourceId = e.target.value;
    updateSimulation();
  });

  el.rngCurrent.addEventListener('input', (e) => {
    state.currentA = parseFloat(e.target.value);
    updateSimulation();
  });

  el.selObs.addEventListener('change', (e) => {
    state.observationMode = e.target.value;
    if (state.observationMode === 'longitudinal') {
      lab3d.setCameraPreset('longitudinal');
    } else {
      lab3d.setCameraPreset('overview');
    }
    updateSimulation();
  });

  el.chkPolarizer.addEventListener('change', (e) => {
    state.polarizerEnabled = e.target.checked;
    updateSimulation();
  });

  el.rngPolarizer.addEventListener('input', (e) => {
    state.polarizerDeg = parseInt(e.target.value, 10);
    updateSimulation();
  });

  el.chkAutoPeaks.addEventListener('change', (e) => {
    state.autoDetect = e.target.checked;
    updateSimulation();
  });

  el.btnDarkroom.addEventListener('click', () => {
    state.darkroom = !state.darkroom;
    el.btnDarkroom.textContent = state.darkroom ? 'Darkroom: ON' : 'Darkroom: OFF';
    el.btnDarkroom.classList.toggle('active', state.darkroom);
    lab3d.setDarkroom(state.darkroom);
  });

  el.btnFieldLines.addEventListener('click', () => {
    state.showFieldLines = !state.showFieldLines;
    el.btnFieldLines.textContent = state.showFieldLines ? 'B-Field Lines: ON' : 'B-Field Lines: OFF';
    el.btnFieldLines.classList.toggle('active', state.showFieldLines);
    lab3d.setShowFieldLines(state.showFieldLines);
  });

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      lab3d.setCameraPreset(btn.dataset.preset);
    });
  });

  // Main Action Buttons: View, Add, Reset, Print
  el.btnView.addEventListener('click', openDigitalModal);
  el.btnAdd.addEventListener('click', addResultRecord);
  el.btnReset.addEventListener('click', resetAll);
  el.btnPrint.addEventListener('click', printReport);

  // Modal Action Buttons
  el.modalBtnAdd.addEventListener('click', addResultRecord);
  el.modalBtnReset.addEventListener('click', resetAll);
  el.modalBtnPrint.addEventListener('click', printReport);
  el.modalBtnClose.addEventListener('click', closeDigitalModal);
  el.digitalModal.addEventListener('click', (e) => {
    if (e.target === el.digitalModal) closeDigitalModal();
  });

  // Guide Modal
  el.btnGuide.addEventListener('click', () => el.guideModal.classList.remove('hidden'));
  el.guideClose.addEventListener('click', () => el.guideModal.classList.add('hidden'));
  el.guideModal.addEventListener('click', (e) => {
    if (e.target === el.guideModal) el.guideModal.classList.add('hidden');
  });

  window.addEventListener('resize', () => {
    if (currentSpectrum) {
      window.ZeemanDigitalScreen.drawLiveSpectrum(el.liveCanvas, currentSpectrum, {
        autoDetect: state.autoDetect
      });
      if (!el.digitalModal.classList.contains('hidden')) {
        renderModalContent();
      }
    }
  });

  // Initial render
  const portalHomeBtn = document.getElementById('btn-portal-home');
  if (portalHomeBtn && window.self === window.top) {
    portalHomeBtn.classList.remove('hidden');
  }
  renderResultsTables();
  updateSimulation();
})();

/**
 * Digital Screen & Multi-Result Automated Spectral Analyzer Renderers
 */
(function (global) {
  'use strict';

  function fitCanvasDPR(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width || canvas.width));
    const h = Math.max(120, Math.floor(rect.height || canvas.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function typeColor(type) {
    if (type === 'pi') return '#fbbf24';
    if (type === 'sigma+') return '#38bdf8';
    return '#f472b6';
  }

  /**
   * Draws live Automated Spectral Lines (CCD strip + intensity curve + auto peak labels)
   */
  function drawLiveSpectrum(canvas, spectrum, options = {}) {
    const { autoDetect = true, printMode = false } = options;
    const { ctx, w, h } = fitCanvasDPR(canvas);

    const bg = printMode ? '#ffffff' : '#060c18';
    const panelBg = printMode ? '#f8fafc' : '#0b1324';
    const border = printMode ? '#cbd5e1' : '#1e293b';
    const textMain = printMode ? '#0f172a' : '#e2e8f0';
    const textMuted = printMode ? '#475569' : '#94a3b8';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const padL = 44;
    const padR = 16;
    const plotW = w - padL - padR;

    // 1. CCD Spectral Strip (top)
    const stripY = 10;
    const stripH = Math.max(36, Math.floor(h * 0.22));
    ctx.fillStyle = '#020617';
    ctx.fillRect(padL, stripY, plotW, stripH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, stripY, plotW, stripH);

    // Center B=0 reference tick
    const zeroX = padL + plotW * 0.5;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.moveTo(zeroX, stripY);
    ctx.lineTo(zeroX, stripY + stripH);
    ctx.stroke();
    ctx.restore();

    if (spectrum.lampOn) {
      const [r, g, b] = spectrum.source.rgb;
      const n = spectrum.xCm.length;
      for (let i = 0; i < n; i++) {
        const val = spectrum.yIntensity[i];
        if (val < 0.015) continue;
        const x = padL + (i / (n - 1)) * plotW;
        const alpha = Math.min(1, val * 1.15);
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.fillRect(x - 0.8, stripY + 2, 2.2, stripH - 4);
      }
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LAMP OFF — Turn ON Spectral Lamp to acquire lines', padL + plotW / 2, stripY + stripH / 2 + 4);
      ctx.textAlign = 'left';
    }

    // 2. Intensity Plot
    const plotY = stripY + stripH + 14;
    const plotH = h - plotY - 28;
    ctx.fillStyle = panelBg;
    ctx.fillRect(padL, plotY, plotW, plotH);
    ctx.strokeStyle = border;
    ctx.strokeRect(padL, plotY, plotW, plotH);

    // Grid lines
    ctx.strokeStyle = printMode ? '#e2e8f0' : 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 1;
    for (let g = 0.25; g < 1; g += 0.25) {
      const gy = plotY + plotH * (1 - g);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
    }

    const ticks = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2];
    ctx.fillStyle = textMuted;
    ctx.font = '10px Consolas, monospace';
    ctx.textAlign = 'center';
    ticks.forEach((tv) => {
      if (Math.abs(tv) > spectrum.rangeCm) return;
      const tx = padL + ((tv + spectrum.rangeCm) / (2 * spectrum.rangeCm)) * plotW;
      ctx.beginPath();
      ctx.moveTo(tx, plotY);
      ctx.lineTo(tx, plotY + plotH);
      ctx.stroke();
      ctx.fillText(tv === 0 ? '0' : tv.toFixed(1), tx, plotY + plotH + 13);
    });

    // Axis titles
    ctx.fillStyle = textMuted;
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillText('Wavenumber Shift Δν̃ (cm⁻¹) relative to λ₀', padL + plotW / 2, h - 3);
    ctx.save();
    ctx.translate(12, plotY + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Intensity (a.u.)', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';

    if (spectrum.lampOn) {
      const n = spectrum.xCm.length;
      const [r, g, b] = spectrum.source.rgb;

      // Filled area
      ctx.beginPath();
      ctx.moveTo(padL, plotY + plotH);
      for (let i = 0; i < n; i++) {
        const x = padL + (i / (n - 1)) * plotW;
        const y = plotY + plotH - spectrum.yIntensity[i] * (plotH - 22);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(padL + plotW, plotY + plotH);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r},${g},${b},${printMode ? 0.18 : 0.22})`;
      ctx.fill();

      // Curve stroke
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = padL + (i / (n - 1)) * plotW;
        const y = plotY + plotH - spectrum.yIntensity[i] * (plotH - 22);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = printMode ? '#0284c7' : spectrum.source.colorHex;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Auto-detected Peak Markers
      if (autoDetect) {
        ctx.textAlign = 'center';
        spectrum.detectedPeaks.forEach((pk, idx) => {
          const px = padL + ((pk.shiftCm + spectrum.rangeCm) / (2 * spectrum.rangeCm)) * plotW;
          const py = plotY + plotH - pk.relIntensity * (plotH - 22);
          const col = printMode ? '#0f172a' : typeColor(pk.type);

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();

          const label = pk.type === 'pi' ? 'π' : (pk.type === 'sigma+' ? 'σ⁺' : 'σ⁻');
          const yStagger = (idx % 2) * 10;
          ctx.font = 'bold 10px Segoe UI, sans-serif';
          ctx.fillText(label, px, Math.max(plotY + 11, py - 6 - yStagger));
        });
        ctx.textAlign = 'left';
      }
    }

    // Legend top-right of plot
    ctx.fillStyle = textMain;
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`λ₀ = ${spectrum.source.wavelengthNm.toFixed(2)} nm | Peaks: ${spectrum.detectedPeaks.length}`, padL + plotW - 6, plotY + 14);
    ctx.textAlign = 'left';
  }

  /**
   * Renders ALL captured results stacked in a single comparison screen
   */
  function drawMultiResultSpectra(canvas, records, selectedId = null, printMode = false) {
    const { ctx, w, h } = fitCanvasDPR(canvas);

    ctx.fillStyle = printMode ? '#ffffff' : '#070d19';
    ctx.fillRect(0, 0, w, h);

    if (!records || records.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No results captured yet. Adjust Current (I) or Source and click "Add" to record multiple results.', w / 2, h / 2);
      ctx.textAlign = 'left';
      return;
    }

    const rowH = Math.max(30, Math.min(48, (h - 24) / records.length));
    const labelW = 185;
    const rightInfoW = 115;
    const stripW = Math.max(100, w - labelW - rightInfoW - 20);
    const rangeCm = 1.4;

    records.forEach((rec, idx) => {
      const y = 8 + idx * rowH;
      const isSelected = rec.id === selectedId;

      ctx.fillStyle = isSelected
        ? (printMode ? '#e0f2fe' : 'rgba(56, 189, 248, 0.14)')
        : (idx % 2 === 0 ? (printMode ? '#f8fafc' : 'rgba(15, 23, 42, 0.65)') : 'transparent');
      ctx.fillRect(6, y, w - 12, rowH - 4);

      if (isSelected) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(6, y, w - 12, rowH - 4);
      }

      // Row metadata
      ctx.fillStyle = printMode ? '#0f172a' : '#e2e8f0';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillText(`#${rec.id} ${rec.sourceShort}`, 12, y + 15);
      ctx.fillStyle = printMode ? '#475569' : '#94a3b8';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(`B=${rec.B.toFixed(3)}T  ${rec.polLabel}`, 12, y + 29);

      // Spectral Strip for this record
      const sx = labelW;
      const sy = y + 4;
      const sh = rowH - 12;
      ctx.fillStyle = '#020617';
      ctx.fillRect(sx, sy, stripW, sh);

      // Center zero marker
      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.beginPath();
      ctx.moveTo(sx + stripW / 2, sy);
      ctx.lineTo(sx + stripW / 2, sy + sh);
      ctx.stroke();

      const [r, g, b] = rec.rgb;
      rec.peaks.forEach((pk) => {
        const px = sx + ((pk.shiftCm + rangeCm) / (2 * rangeCm)) * stripW;
        if (px < sx || px > sx + stripW) return;
        ctx.strokeStyle = `rgba(${r},${g},${b},${Math.max(0.45, pk.relIntensity)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px, sy + 2);
        ctx.lineTo(px, sy + sh - 2);
        ctx.stroke();
      });

      // Right numeric summary
      ctx.fillStyle = printMode ? '#0284c7' : '#38bdf8';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillText(`Δν̃:${rec.maxShiftCm.toFixed(3)}`, sx + stripW + 10, y + 15);
      ctx.fillStyle = printMode ? '#059669' : '#34d399';
      ctx.fillText(`Peaks:${rec.peakCount}`, sx + stripW + 10, y + 29);
    });
  }

  /**
   * Draws Δν̃_L vs B linear regression plot across multiple results
   */
  function drawCalibrationRegressionPlot(canvas, records, analysis, printMode = false) {
    const { ctx, w, h } = fitCanvasDPR(canvas);
    ctx.fillStyle = printMode ? '#ffffff' : '#070d19';
    ctx.fillRect(0, 0, w, h);

    const padL = 52;
    const padR = 20;
    const padT = 28;
    const padB = 34;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    const gridCol = printMode ? '#e2e8f0' : 'rgba(51,65,85,0.45)';
    const textCol = printMode ? '#0f172a' : '#cbd5e1';

    ctx.fillStyle = printMode ? '#f8fafc' : '#0b1324';
    ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeStyle = printMode ? '#cbd5e1' : '#1e293b';
    ctx.strokeRect(padL, padT, pw, ph);

    const maxB = 1.3;
    const maxNu = 0.65;

    ctx.strokeStyle = gridCol;
    ctx.font = '10px Consolas, monospace';
    ctx.fillStyle = printMode ? '#475569' : '#94a3b8';

    for (let b = 0; b <= 1.21; b += 0.3) {
      const x = padL + (b / maxB) * pw;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + ph);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(b.toFixed(1), x, padT + ph + 13);
    }

    for (let nu = 0; nu <= 0.61; nu += 0.15) {
      const y = padT + ph - (nu / maxNu) * ph;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + pw, y);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(nu.toFixed(2), padL - 6, y + 3);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = textCol;
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillText('Magnetic Field B (Tesla)', padL + pw / 2, h - 5);
    ctx.save();
    ctx.translate(14, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Lorentz Shift Δν̃_L (cm⁻¹)', 0, 0);
    ctx.restore();

    // Theoretical reference line
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT + ph);
    ctx.lineTo(
      padL + (1.25 / maxB) * pw,
      padT + ph - ((1.25 * global.ZeemanPhysics.CONSTANTS.LORENTZ_CM_PER_T) / maxNu) * ph
    );
    ctx.stroke();
    ctx.restore();

    // Fitted line if valid
    if (analysis && analysis.slopeCmPerT) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT + ph);
      ctx.lineTo(
        padL + (1.25 / maxB) * pw,
        padT + ph - ((1.25 * analysis.slopeCmPerT) / maxNu) * ph
      );
      ctx.stroke();
    }

    // Data points
    const valid = (records || []).filter((r) => r.B > 0.01 && r.lorentzExpCm > 0);
    valid.forEach((r) => {
      const px = padL + (r.B / maxB) * pw;
      const py = padT + ph - (r.lorentzExpCm / maxNu) * ph;
      ctx.fillStyle = r.colorHex;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = textCol;
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    if (analysis && analysis.eOverM) {
      ctx.fillText(
        `Fitted e/m = ${(analysis.eOverM / 1e11).toFixed(3)} × 10¹¹ C/kg  (Err: ${analysis.errorPct.toFixed(2)}%)`,
        padL + 6,
        18
      );
    } else {
      ctx.fillText('Add readings with B > 0 T to plot Δν̃_L vs B linearity', padL + 6, 18);
    }
  }

  /**
   * Draws Quantum Energy-Level Zeeman Splitting Diagram
   */
  function drawEnergyLevelDiagram(canvas, spectrum) {
    const { ctx, w, h } = fitCanvasDPR(canvas);
    ctx.fillStyle = '#070d19';
    ctx.fillRect(0, 0, w, h);

    const src = spectrum.source;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.fillText(`${src.name}: ${src.upperLabel} (g₂=${src.g2.toFixed(2)}) → ${src.lowerLabel} (g₁=${src.g1.toFixed(2)})`, 12, 20);

    const m2Vals = [];
    for (let m = src.upper.J; m >= -src.upper.J - 1e-9; m -= 1) m2Vals.push(Number(m.toFixed(2)));
    const m1Vals = [];
    for (let m = src.lower.J; m >= -src.lower.J - 1e-9; m -= 1) m1Vals.push(Number(m.toFixed(2)));

    const unsplitX1 = 22;
    const unsplitX2 = 95;
    const splitX1 = 155;
    const splitX2 = w - 26;

    const upperTopLimit = 44;
    const lowerBotLimit = h - 18;
    const maxOffsetUpper = Math.max(0.5, src.upper.J * src.g2);
    const maxOffsetLower = Math.max(0.5, src.lower.J * src.g1);
    const maxAvailHalf = Math.min(26, (lowerBotLimit - upperTopLimit) * 0.24);
    const maxSpanFactor = Math.max(maxOffsetUpper, maxOffsetLower);
    const bRatio = 0.3 + 0.7 * Math.min(1, spectrum.B / 1.2);
    const scale = (maxAvailHalf / maxSpanFactor) * bRatio;

    const upperBaseY = upperTopLimit + maxOffsetUpper * scale + 2;
    const lowerBaseY = lowerBotLimit - maxOffsetLower * scale - 2;

    // Unsplit lines
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(unsplitX1, upperBaseY);
    ctx.lineTo(unsplitX2, upperBaseY);
    ctx.moveTo(unsplitX1, lowerBaseY);
    ctx.lineTo(unsplitX2, lowerBaseY);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillText('B = 0', unsplitX1 + 14, upperBaseY - 8);

    const upperPos = {};
    m2Vals.forEach((m) => {
      const y = upperBaseY - m * src.g2 * scale;
      upperPos[m] = y;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(splitX1, y);
      ctx.lineTo(splitX2, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(100,116,139,0.4)';
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(unsplitX2, upperBaseY);
      ctx.lineTo(splitX1, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#bae6fd';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(`M=${m > 0 ? '+' : ''}${m}`, splitX2 - 44, y - 3);
    });

    const lowerPos = {};
    m1Vals.forEach((m) => {
      const y = lowerBaseY - m * src.g1 * scale;
      lowerPos[m] = y;
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(splitX1, y);
      ctx.lineTo(splitX2, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(100,116,139,0.4)';
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(unsplitX2, lowerBaseY);
      ctx.lineTo(splitX1, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#ddd6fe';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(`M=${m > 0 ? '+' : ''}${m}`, splitX2 - 44, y - 3);
    });

    // Transition arrows
    const trans = spectrum.rawComponents;
    const spanX = splitX2 - splitX1 - 65;
    trans.forEach((t, idx) => {
      if (t.intensity <= 0.01) return;
      const x = splitX1 + 16 + ((idx + 0.5) / trans.length) * spanX;
      const yTop = upperPos[t.m2];
      const yBot = lowerPos[t.m1];
      ctx.strokeStyle = typeColor(t.type);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x, yBot);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = typeColor(t.type);
      ctx.beginPath();
      ctx.moveTo(x, yBot);
      ctx.lineTo(x - 3, yBot - 6);
      ctx.lineTo(x + 3, yBot - 6);
      ctx.closePath();
      ctx.fill();
    });
  }

  global.ZeemanDigitalScreen = {
    drawLiveSpectrum,
    drawMultiResultSpectra,
    drawCalibrationRegressionPlot,
    drawEnergyLevelDiagram
  };
})(window);

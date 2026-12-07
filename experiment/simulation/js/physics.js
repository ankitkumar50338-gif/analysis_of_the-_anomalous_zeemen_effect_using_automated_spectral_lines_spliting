/**
 * Physics Engine for Anomalous & Normal Zeeman Effect
 * Computes Landé g-factors, allowed ΔM_J transitions, relative dipole intensities,
 * automated CCD spectral line profiles, peak detection, and e/m linear regression.
 */
(function (global) {
  'use strict';

  const CONSTANTS = {
    E_OVER_M_TRUE: 1.758820e11, // C/kg
    MU_B_TRUE: 9.274010e-24,    // J/T
    H_PLANCK: 6.62607015e-34,   // J·s
    C_LIGHT: 2.99792458e8,      // m/s
    // Lorentz unit Δν̃_L / B in cm^-1 / T = μ_B / (100 * h * c)
    LORENTZ_CM_PER_T: 0.4668645,
    COIL_CONSTANT_T_PER_A: 0.24 // B = 0.24 * I (0 - 5 A -> 0 - 1.20 T)
  };

  /**
   * Computes Landé g-factor:
   * g_J = 1 + [J(J+1) + S(S+1) - L(L+1)] / [2J(J+1)]
   */
  function landeG(S, L, J) {
    if (J === 0) return 0;
    return 1 + (J * (J + 1) + S * (S + 1) - L * (L + 1)) / (2 * J * (J + 1));
  }

  /**
   * Relative dipole transition intensity for Zeeman sublevels (transverse view).
   * Normalized consistently per transition multiplet.
   */
  function relativeIntensity(J2, M2, J1, M1) {
    const dM = M2 - M1;
    if (Math.abs(dM) > 1) return 0;

    if (J2 === J1) {
      // J -> J
      if (dM === 0) return 4 * M2 * M2;
      if (dM === 1) return (J2 + M2) * (J2 - M2 + 1);
      return (J2 - M2) * (J2 + M2 + 1);
    } else if (J2 === J1 + 1) {
      // J1+1 -> J1 (J2 > J1)
      if (dM === 0) return 4 * (J2 * J2 - M2 * M2);
      if (dM === 1) return (J2 + M2) * (J2 + M2 - 1);
      return (J2 - M2) * (J2 - M2 - 1);
    } else if (J2 === J1 - 1) {
      // J1-1 -> J1 (J2 < J1)
      if (dM === 0) return 4 * (J1 * J1 - M1 * M1);
      if (dM === 1) return (J1 - M1) * (J1 - M1 + 1);
      return (J1 + M1) * (J1 + M1 + 1);
    }
    return 1;
  }

  /**
   * Builds all allowed ΔM_J = 0, ±1 transitions for a given atomic multiplet.
   */
  function buildTransitions(upper, lower) {
    const g2 = landeG(upper.S, upper.L, upper.J);
    const g1 = landeG(lower.S, lower.L, lower.J);
    const transitions = [];

    const m2List = [];
    for (let m = -upper.J; m <= upper.J + 1e-9; m += 1) {
      m2List.push(Number(m.toFixed(2)));
    }
    const m1List = [];
    for (let m = -lower.J; m <= lower.J + 1e-9; m += 1) {
      m1List.push(Number(m.toFixed(2)));
    }

    let maxInt = 0;
    for (const m2 of m2List) {
      for (const m1 of m1List) {
        const dM = Math.round(m2 - m1);
        if (Math.abs(dM) <= 1) {
          const lorentzFactor = Number((m2 * g2 - m1 * g1).toFixed(6));
          const rawInt = relativeIntensity(upper.J, m2, lower.J, m1);
          if (rawInt > maxInt) maxInt = rawInt;
          transitions.push({
            m2,
            m1,
            dM,
            type: dM === 0 ? 'pi' : (dM === 1 ? 'sigma+' : 'sigma-'),
            lorentzFactor,
            rawIntensity: rawInt
          });
        }
      }
    }

    for (const t of transitions) {
      t.normIntensity = maxInt > 0 ? t.rawIntensity / maxInt : 1;
    }

    transitions.sort((a, b) => a.lorentzFactor - b.lorentzFactor);
    return { g2, g1, transitions };
  }

  const SOURCES = {
    Na_D1: {
      id: 'Na_D1',
      name: 'Sodium D₁ Line',
      shortName: 'Na D₁ (589.6 nm)',
      element: 'Sodium (Na)',
      wavelengthNm: 589.59,
      colorHex: '#ffb300',
      rgb: [255, 179, 0],
      upperLabel: '²P₁/₂',
      lowerLabel: '²S₁/₂',
      upper: { S: 0.5, L: 1, J: 0.5 },
      lower: { S: 0.5, L: 0, J: 0.5 },
      typeLabel: 'Anomalous Quartet (4 lines)',
      description: 'Classic anomalous Zeeman splitting into 4 equally-spaced components (±2/3, ±4/3 Lorentz units).'
    },
    Na_D2: {
      id: 'Na_D2',
      name: 'Sodium D₂ Line',
      shortName: 'Na D₂ (589.0 nm)',
      element: 'Sodium (Na)',
      wavelengthNm: 588.99,
      colorHex: '#ff9800',
      rgb: [255, 152, 0],
      upperLabel: '²P₃/₂',
      lowerLabel: '²S₁/₂',
      upper: { S: 0.5, L: 1, J: 1.5 },
      lower: { S: 0.5, L: 0, J: 0.5 },
      typeLabel: 'Anomalous Sextet (6 lines)',
      description: 'Anomalous Zeeman sextet with characteristic 1:3:4:4:3:1 intensity pattern (±1/3, ±1, ±5/3 Lorentz units).'
    },
    Hg_546: {
      id: 'Hg_546',
      name: 'Mercury Green Line',
      shortName: 'Hg Green (546.1 nm)',
      element: 'Mercury (Hg)',
      wavelengthNm: 546.07,
      colorHex: '#38e86b',
      rgb: [56, 232, 107],
      upperLabel: '³S₁',
      lowerLabel: '³P₂',
      upper: { S: 1, L: 0, J: 1 },
      lower: { S: 1, L: 1, J: 2 },
      typeLabel: 'Anomalous Nonet (9 lines)',
      description: 'Triplet-system anomalous Zeeman splitting yielding 3 π and 6 σ components (9 distinct spectral lines).'
    },
    Cd_644: {
      id: 'Cd_644',
      name: 'Cadmium Red Line',
      shortName: 'Cd Red (643.8 nm)',
      element: 'Cadmium (Cd)',
      wavelengthNm: 643.85,
      colorHex: '#ff3b4e',
      rgb: [255, 59, 78],
      upperLabel: '¹D₂',
      lowerLabel: '¹P₁',
      upper: { S: 0, L: 2, J: 2 },
      lower: { S: 0, L: 1, J: 1 },
      typeLabel: 'Normal Triplet (3 lines, S=0)',
      description: 'Singlet transition (S = 0, g₁ = g₂ = 1) exhibiting Normal Zeeman triplet (0, ±1 Lorentz units) for comparison.'
    }
  };

  // Precompute transition structures for all sources
  Object.values(SOURCES).forEach((src) => {
    const built = buildTransitions(src.upper, src.lower);
    src.g2 = built.g2;
    src.g1 = built.g1;
    src.transitions = built.transitions;
  });

  function formatFraction(val) {
    const sign = val < -1e-6 ? '-' : (val > 1e-6 ? '+' : '');
    const abs = Math.abs(val);
    if (abs < 1e-6) return '0';
    const denoms = [1, 2, 3, 4, 6];
    for (const d of denoms) {
      const n = Math.round(abs * d);
      if (Math.abs(abs - n / d) < 1e-4) {
        return d === 1 ? `${sign}${n}` : `${sign}${n}/${d}`;
      }
    }
    return `${sign}${abs.toFixed(2)}`;
  }

  /**
   * Computes complete spectral state for current apparatus settings.
   */
  function computeSpectrum(params) {
    const {
      sourceId = 'Na_D1',
      lampOn = true,
      currentA = 2.5,
      polarizerEnabled = false,
      polarizerDeg = 0,
      observationMode = 'transverse', // 'transverse' | 'longitudinal'
      rangeCm = 1.4 // half-width of automated spectrometer window in cm^-1
    } = params;

    const src = SOURCES[sourceId] || SOURCES.Na_D1;
    const B = Number((currentA * CONSTANTS.COIL_CONSTANT_T_PER_A).toFixed(4));
    const lorentzCm = B * CONSTANTS.LORENTZ_CM_PER_T;
    // Δλ (pm) = λ0^2 (nm^2) * Δν̃ (cm^-1) * 1e-4
    const pmPerCm = src.wavelengthNm * src.wavelengthNm * 1e-4;

    const thetaRad = (polarizerDeg * Math.PI) / 180;
    const piWeight = observationMode === 'longitudinal'
      ? 0
      : (polarizerEnabled ? Math.pow(Math.cos(thetaRad), 2) : 1.0);
    const sigmaWeight = observationMode === 'longitudinal'
      ? 1.0 // circular polarization passes regardless of linear polarizer angle (half intensity)
      : (polarizerEnabled ? Math.pow(Math.sin(thetaRad), 2) : 1.0);

    // Individual active line components
    const rawComponents = src.transitions.map((t) => {
      const weight = t.type === 'pi' ? piWeight : sigmaWeight;
      const intensity = lampOn ? t.normIntensity * weight : 0;
      const shiftCm = t.lorentzFactor * lorentzCm;
      const shiftPm = -shiftCm * pmPerCm;
      return {
        ...t,
        lorentzText: formatFraction(t.lorentzFactor),
        intensity,
        shiftCm,
        shiftPm,
        wavelengthNm: src.wavelengthNm + shiftPm * 1e-3
      };
    });

    // Generate automated CCD spectrum across N_PIXELS
    const N_PIXELS = 720;
    const sigmaWidth = 0.022; // instrumental linewidth in cm^-1 (Fabry-Perot finesse)
    const xCm = new Float64Array(N_PIXELS);
    const yIntensity = new Float64Array(N_PIXELS);

    for (let i = 0; i < N_PIXELS; i++) {
      const x = -rangeCm + (2 * rangeCm * i) / (N_PIXELS - 1);
      xCm[i] = x;
      let val = 0;
      if (lampOn) {
        for (const comp of rawComponents) {
          if (comp.intensity <= 0.005) continue;
          const dx = x - comp.shiftCm;
          // Pseudo-Voigt (mostly Gaussian + slight Lorentzian wings)
          val += comp.intensity * Math.exp(-(dx * dx) / (2 * sigmaWidth * sigmaWidth));
        }
      }
      yIntensity[i] = val;
    }

    // Normalize profile peak to max = 1.0 when lamp is on
    let maxProfile = 0;
    for (let i = 0; i < N_PIXELS; i++) {
      if (yIntensity[i] > maxProfile) maxProfile = yIntensity[i];
    }
    if (maxProfile > 0) {
      for (let i = 0; i < N_PIXELS; i++) {
        yIntensity[i] /= maxProfile;
      }
    }

    // Automated peak detection on the synthesized CCD curve
    const detectedPeaks = [];
    if (lampOn && maxProfile > 0) {
      for (let i = 1; i < N_PIXELS - 1; i++) {
        if (
          yIntensity[i] > 0.04 &&
          yIntensity[i] >= yIntensity[i - 1] &&
          yIntensity[i] > yIntensity[i + 1]
        ) {
          // Parabolic sub-pixel peak interpolation
          const yL = yIntensity[i - 1];
          const yC = yIntensity[i];
          const yR = yIntensity[i + 1];
          const denom = yL - 2 * yC + yR;
          const delta = denom !== 0 ? 0.5 * (yL - yR) / denom : 0;
          const step = (2 * rangeCm) / (N_PIXELS - 1);
          const peakCm = xCm[i] + delta * step;

          // Match nearest contributing component type
          let nearest = null;
          let bestDist = Infinity;
          for (const c of rawComponents) {
            if (c.intensity <= 0.01) continue;
            const d = Math.abs(c.shiftCm - peakCm);
            if (d < bestDist) {
              bestDist = d;
              nearest = c;
            }
          }

          detectedPeaks.push({
            shiftCm: peakCm,
            shiftPm: -peakCm * pmPerCm,
            relIntensity: yC,
            type: nearest ? nearest.type : 'pi',
            lorentzFactor: nearest ? nearest.lorentzFactor : 0,
            lorentzText: nearest ? nearest.lorentzText : '0'
          });
        }
      }
    }

    // Effective outer/reference splitting for single-reading e/m estimate
    let maxAbsShiftCm = 0;
    let maxOuterLorentz = 0;
    let experimentalLorentzCm = 0;

    if (detectedPeaks.length > 1 && B > 0.01) {
      let bestShift = 0;
      let bestFactor = 0;
      for (const p of detectedPeaks) {
        if (Math.abs(p.shiftCm) > bestShift && Math.abs(p.lorentzFactor) > 0.05) {
          bestShift = Math.abs(p.shiftCm);
          bestFactor = Math.abs(p.lorentzFactor);
        }
      }
      maxAbsShiftCm = bestShift;
      maxOuterLorentz = bestFactor;
      if (bestFactor > 0) {
        experimentalLorentzCm = bestShift / bestFactor;
      }
    }

    // e/m = (4 * π * c * 100 * Δν̃_L) / B
    const eOverM = (B > 0.01 && experimentalLorentzCm > 0)
      ? (4 * Math.PI * CONSTANTS.C_LIGHT * 100 * experimentalLorentzCm) / B
      : null;

    // μ_B = 100 * h * c * (Δν̃_L / B)
    const muB = (B > 0.01 && experimentalLorentzCm > 0)
      ? (100 * CONSTANTS.H_PLANCK * CONSTANTS.C_LIGHT * experimentalLorentzCm) / B
      : null;

    return {
      source: src,
      lampOn,
      currentA,
      B,
      polarizerEnabled,
      polarizerDeg,
      observationMode,
      lorentzCm,
      pmPerCm,
      rangeCm,
      rawComponents,
      xCm,
      yIntensity,
      detectedPeaks,
      maxAbsShiftCm,
      maxAbsShiftPm: maxAbsShiftCm * pmPerCm,
      maxOuterLorentz,
      experimentalLorentzCm,
      eOverM,
      muB
    };
  }

  /**
   * Computes linear regression slope of Δν̃_L (cm^-1) vs B (T) across multiple captured results.
   */
  function analyzeMultipleResults(records) {
    const valid = records.filter((r) => r.B > 0.01 && r.lorentzExpCm > 0);
    if (valid.length === 0) {
      return {
        count: records.length,
        validCount: 0,
        slopeCmPerT: null,
        eOverM: null,
        muB: null,
        errorPct: null
      };
    }

    // Zero-intercept least squares: y = m * x -> m = sum(x*y) / sum(x*x)
    let sumXY = 0;
    let sumXX = 0;
    for (const r of valid) {
      sumXY += r.B * r.lorentzExpCm;
      sumXX += r.B * r.B;
    }

    const slope = sumXX > 0 ? sumXY / sumXX : CONSTANTS.LORENTZ_CM_PER_T;
    const eOverM = 4 * Math.PI * CONSTANTS.C_LIGHT * 100 * slope;
    const muB = 100 * CONSTANTS.H_PLANCK * CONSTANTS.C_LIGHT * slope;
    const errorPct = Math.abs((eOverM - CONSTANTS.E_OVER_M_TRUE) / CONSTANTS.E_OVER_M_TRUE) * 100;

    return {
      count: records.length,
      validCount: valid.length,
      slopeCmPerT: slope,
      eOverM,
      muB,
      errorPct
    };
  }

  global.ZeemanPhysics = {
    CONSTANTS,
    SOURCES,
    computeSpectrum,
    analyzeMultipleResults,
    formatFraction
  };
})(window);

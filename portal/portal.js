(function () {
  'use strict';

  const QUIZZES = {
    pretest: [
      {
        question: 'What physical property of the electron causes the Anomalous Zeeman Effect as opposed to the Normal Zeeman Effect?',
        answers: {
          a: 'Electron orbital mass variation',
          b: 'Non-zero total electron spin (S ≠ 0) and spin-orbit coupling',
          c: 'Nuclear quadrupole moment',
          d: 'Thermal Doppler broadening in the lamp'
        },
        explanations: {
          a: 'Orbital mass variation does not create anomalous Landé g-factors.',
          b: 'Correct! When total spin S ≠ 0, the spin gyromagnetic ratio (g_s ≈ 2) causes different levels to have different Landé g-factors.',
          c: 'Nuclear quadrupole effects relate to hyperfine structure, not the Zeeman effect.',
          d: 'Doppler broadening widens lines rather than splitting them into anomalous multiplets.'
        },
        correctAnswer: 'b'
      },
      {
        question: 'Which optical instrument is placed between the polarizer and detector in a Zeeman setup to resolve sub-picometer spectral line splitting?',
        answers: {
          a: 'Convex magnifying glass',
          b: 'Fabry-Pérot Etalon',
          c: 'Simple plane mirror',
          d: 'Fresnel biprism'
        },
        explanations: {
          a: 'A simple magnifying glass has no spectral dispersion or interferometric resolving power.',
          b: 'Correct! A Fabry-Pérot Etalon provides very high resolving power needed to separate closely spaced Zeeman components.',
          c: 'A plane mirror only reflects light without resolving wavelengths.',
          d: 'A Fresnel biprism is used for monochromatic two-beam spatial interference, not high-resolution spectroscopy.'
        },
        correctAnswer: 'b'
      },
      {
        question: 'What are the electric dipole selection rules for the magnetic quantum number M_J in the Zeeman effect?',
        answers: {
          a: 'ΔM_J = 0, ±1',
          b: 'ΔM_J = ±2 only',
          c: 'ΔM_J = 0 only',
          d: 'ΔM_J can take any integer value'
        },
        explanations: {
          a: 'Correct! Electric dipole transitions allow ΔM_J = 0 (π) and ΔM_J = ±1 (σ±).',
          b: 'ΔM_J = ±2 corresponds to electric quadrupole transitions, which are forbidden in standard dipole emission.',
          c: 'ΔM_J = ±1 transitions are also allowed.',
          d: 'Angular momentum conservation restricts dipole transitions to |ΔM_J| ≤ 1.'
        },
        correctAnswer: 'a'
      },
      {
        question: 'Which transition exhibits the Normal Zeeman triplet (3 lines) because S = 0?',
        answers: {
          a: 'Sodium D₁ (²P₁/₂ → ²S₁/₂)',
          b: 'Sodium D₂ (²P₃/₂ → ²S₁/₂)',
          c: 'Cadmium Red (¹D₂ → ¹P₁)',
          d: 'Mercury Green (³S₁ → ³P₂)'
        },
        explanations: {
          a: 'Sodium D₁ has S = 1/2 and splits into 4 lines.',
          b: 'Sodium D₂ has S = 1/2 and splits into 6 lines.',
          c: 'Correct! Singlet states have S = 0 so g_J = 1 for both levels, producing a Normal Zeeman triplet.',
          d: 'Mercury 546.1 nm is a triplet transition (S = 1) producing 9 lines.'
        },
        correctAnswer: 'c'
      }
    ],
    posttest: [
      {
        question: 'Into how many spectral components does the Sodium D₁ line (²P₁/₂ → ²S₁/₂) split in a transverse magnetic field?',
        answers: {
          a: '3 lines (normal triplet)',
          b: '4 lines (anomalous quartet)',
          c: '6 lines (anomalous sextet)',
          d: '9 lines (anomalous nonet)'
        },
        explanations: {
          a: '3 lines occur in the Normal Zeeman effect (S = 0).',
          b: 'Correct! With g₂ = 2/3 and g₁ = 2, Sodium D₁ splits into 4 components at ±2/3 (π) and ±4/3 (σ) Lorentz units.',
          c: '6 lines correspond to the Sodium D₂ transition (²P₃/₂ → ²S₁/₂).',
          d: '9 lines correspond to the Mercury Green 546.1 nm line (³S₁ → ³P₂).'
        },
        correctAnswer: 'b'
      },
      {
        question: 'When viewing the Zeeman spectrum longitudinally (parallel to B), which components disappear?',
        answers: {
          a: 'σ⁺ components',
          b: 'σ⁻ components',
          c: 'π components (ΔM_J = 0)',
          d: 'All components disappear'
        },
        explanations: {
          a: 'σ⁺ circularly polarized light propagates along B.',
          b: 'σ⁻ circularly polarized light propagates along B.',
          c: 'Correct! A dipole oscillating parallel to B (π, ΔM_J = 0) does not radiate along its own axis.',
          d: 'Circularly polarized σ⁺ and σ⁻ lines remain visible along B.'
        },
        correctAnswer: 'c'
      },
      {
        question: 'In transverse observation, setting the linear polarizer to 90° (perpendicular to B) transmits which Zeeman lines?',
        answers: {
          a: 'Only π components',
          b: 'Only σ⁺ and σ⁻ components',
          c: 'Neither π nor σ components',
          d: 'Only the unshifted central line'
        },
        explanations: {
          a: 'π components are polarized parallel to B (0°).',
          b: 'Correct! σ± components are linearly polarized perpendicular to B when observed transversely.',
          c: 'Light polarized perpendicular to B passes through at 90°.',
          d: 'In anomalous transitions like Na D₁ and D₂, there is no unshifted central line.'
        },
        correctAnswer: 'b'
      },
      {
        question: 'From a plot of the Lorentz wavenumber shift Δν̃_L (in cm⁻¹) versus magnetic field B (in Tesla), how is e/m determined?',
        answers: {
          a: 'e/m = 400 π c × slope',
          b: 'e/m = slope / (4 π c)',
          c: 'e/m = h c × slope',
          d: 'e/m = B / slope'
        },
        explanations: {
          a: 'Correct! Since Δν̃_L (cm⁻¹) = eB / (400 π m_e c), the slope Δν̃_L / B gives e/m = 400 π c × slope.',
          b: 'Watch the unit conversion between m⁻¹ and cm⁻¹ and the numerator/denominator placement of c.',
          c: 'hc × slope gives the Bohr magneton μ_B (with the 100 cm/m factor), not e/m.',
          d: 'Dividing B by slope does not yield e/m.'
        },
        correctAnswer: 'a'
      }
    ]
  };

  const sidebar = document.getElementById('vlab-sidebar');
  const toggleBtn = document.getElementById('btn-sidebar-toggle');
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
  }

  function activateTab(tabId) {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tabId}`);
    });
    if (history.replaceState) {
      history.replaceState(null, '', `#${tabId}`);
    }
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      activateTab(btn.dataset.goto);
    });
  });

  // Render Quizzes
  function renderQuiz(quizKey) {
    const container = document.getElementById(`${quizKey}-questions`);
    const questions = QUIZZES[quizKey];
    container.innerHTML = '';

    questions.forEach((q, idx) => {
      const box = document.createElement('div');
      box.className = 'quiz-question';
      box.innerHTML = `<h4>Q${idx + 1}. ${q.question}</h4>`;

      const opts = document.createElement('div');
      opts.className = 'quiz-options';
      Object.entries(q.answers).forEach(([key, text]) => {
        const label = document.createElement('label');
        label.className = 'quiz-option';
        label.innerHTML = `
          <input type="radio" name="${quizKey}-q-${idx}" value="${key}" />
          <span><strong>(${key.toUpperCase()})</strong> ${text}</span>
        `;
        opts.appendChild(label);
      });
      box.appendChild(opts);

      const fb = document.createElement('div');
      fb.className = 'quiz-feedback hidden';
      fb.id = `${quizKey}-fb-${idx}`;
      box.appendChild(fb);

      container.appendChild(box);
    });
  }

  function submitQuiz(quizKey) {
    const questions = QUIZZES[quizKey];
    let score = 0;

    questions.forEach((q, idx) => {
      const checked = document.querySelector(`input[name="${quizKey}-q-${idx}"]:checked`);
      const fb = document.getElementById(`${quizKey}-fb-${idx}`);
      fb.classList.remove('hidden', 'correct', 'wrong');

      if (!checked) {
        fb.classList.add('wrong');
        fb.textContent = `Not answered. Correct answer: (${q.correctAnswer.toUpperCase()}) — ${q.explanations[q.correctAnswer]}`;
        return;
      }

      const ans = checked.value;
      if (ans === q.correctAnswer) {
        score += 1;
        fb.classList.add('correct');
        fb.textContent = `✓ ${q.explanations[ans]}`;
      } else {
        fb.classList.add('wrong');
        fb.textContent = `✗ ${q.explanations[ans]} (Correct: ${q.correctAnswer.toUpperCase()})`;
      }
    });

    const banner = document.getElementById(`${quizKey}-score`);
    banner.classList.remove('hidden');
    banner.textContent = `Score: ${score} / ${questions.length} (${Math.round((score / questions.length) * 100)}%)`;
  }

  function resetQuiz(quizKey) {
    renderQuiz(quizKey);
    const banner = document.getElementById(`${quizKey}-score`);
    banner.classList.add('hidden');
  }

  ['pretest', 'posttest'].forEach((k) => {
    renderQuiz(k);
    document.getElementById(`${k}-submit`).addEventListener('click', () => submitQuiz(k));
    document.getElementById(`${k}-reset`).addEventListener('click', () => resetQuiz(k));
  });

  // Feedback Star Rating & Submission
  let starRating = 5;
  const starButtons = document.querySelectorAll('.star-btn');
  function updateStars(val) {
    starRating = val;
    starButtons.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.star) <= val);
    });
  }
  starButtons.forEach((b) => {
    b.addEventListener('click', () => updateStars(Number(b.dataset.star)));
  });
  updateStars(5);

  const FEEDBACK_STORAGE_KEY = 'zeeman_vlab_feedback_v1';
  function loadFeedback() {
    try {
      return JSON.parse(localStorage.getItem(FEEDBACK_STORAGE_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function renderFeedbackList() {
    const listEl = document.getElementById('feedback-list');
    const items = loadFeedback();
    if (items.length === 0) {
      listEl.innerHTML = '';
      return;
    }
    listEl.innerHTML = '<h3>Submitted Feedback</h3>';
    items.slice().reverse().forEach((item) => {
      const div = document.createElement('div');
      div.className = 'feedback-item';
      div.innerHTML = `
        <div><strong>${item.name}</strong> (${item.institute || 'Student'}) — Rating: ${'★'.repeat(item.rating)}${'☆'.repeat(5 - item.rating)} · ${item.date}</div>
        <div style="margin-top:4px; color:#475569;">3D Lab: ${item.simQuality} | Theory & Quizzes: ${item.contentQuality}</div>
        ${item.comments ? `<p style="margin-top:6px; color:#1f2937;">${item.comments}</p>` : ''}
      `;
      listEl.appendChild(div);
    });
  }

  document.getElementById('feedback-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('fb-name').value.trim() || 'Anonymous Student';
    const instituteInput = document.getElementById('fb-institute').value.trim();
    const simQuality = document.getElementById('fb-sim-quality').value;
    const contentQuality = document.getElementById('fb-content-quality').value;
    const comments = document.getElementById('fb-comments').value.trim();

    const items = loadFeedback();
    items.push({
      name: nameInput,
      institute: instituteInput,
      rating: starRating,
      simQuality,
      contentQuality,
      comments,
      date: new Date().toLocaleString()
    });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}

    const status = document.getElementById('feedback-status');
    status.classList.remove('hidden');
    status.textContent = 'Thank you! Your feedback has been recorded.';
    e.target.reset();
    updateStars(5);
    renderFeedbackList();
  });

  renderFeedbackList();

  // Handle initial hash
  const validTabs = ['aim', 'theory', 'pretest', 'procedure', 'simulation', 'posttest', 'references', 'feedback'];
  const hashTab = (window.location.hash || '').replace('#', '').toLowerCase();
  if (validTabs.includes(hashTab)) {
    activateTab(hashTab);
  }
})();

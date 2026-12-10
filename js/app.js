let cachedOutline = null;
let presenterIndex = 0;

function showView(viewName) {
  document.querySelectorAll('.app-view').forEach((sec) => sec.classList.add('d-none'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.remove('d-none');

  document.querySelectorAll('.nav-link[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'editor') SlideEditor.renderAll();
}

function setLoading(isLoading, title = 'Generating with Gemini AI...', subtitle = 'Crafting slides, visuals, and speaker notes') {
  const overlay = document.getElementById('loadingOverlay');
  if (!overlay) return;
  document.getElementById('loadingTitle').textContent = title;
  document.getElementById('loadingSubtitle').textContent = subtitle;
  overlay.classList.toggle('d-none', !isLoading);
}

function showToast(message, type = 'primary') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center text-bg-${type} border-0 show mb-2`;
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${SlideEditor.escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" onclick="this.parentElement.parentElement.remove()"></button>
    </div>
  `;
  container.appendChild(toastEl);
  setTimeout(() => toastEl.remove(), 4500);
}

function applyProfessionalTemplate(themeId = DEFAULT_PROFESSIONAL_TEMPLATE_ID) {
  const selectedTheme = getThemeById(themeId);
  SlideEditor.state.themeId = selectedTheme.id;
  SlideEditor.state.fontFamily = selectedTheme.font;
  const editorSel = document.getElementById('editorThemeSelect');
  if (editorSel) editorSel.value = selectedTheme.id;
}

function populateThemeSelectors() {
  const creatorSel = document.getElementById('creatorThemeSelect');
  const editorSel = document.getElementById('editorThemeSelect');
  if (!creatorSel || !editorSel) return;

  creatorSel.innerHTML = '';
  editorSel.innerHTML = '';
  creatorSel.add(new Option('Auto (AI picks the best match)', 'auto'));

  PPT_THEMES.forEach((t) => {
    creatorSel.add(new Option(`${t.name} (${t.category})`, t.id));
    editorSel.add(new Option(`${t.name}`, t.id));
  });

  applyProfessionalTemplate(DEFAULT_PROFESSIONAL_TEMPLATE_ID);
  renderThemeGallery('all');
}

function renderThemeGallery(filter) {
  const gallery = document.getElementById('themeGalleryGrid');
  if (!gallery) return;
  gallery.innerHTML = '';

  const filtered = filter === 'all' ? PPT_THEMES : PPT_THEMES.filter((t) => t.category === filter);
  filtered.forEach((t) => {
    const col = document.createElement('div');
    col.className = 'col-sm-6 col-md-4 col-lg-3';
    col.innerHTML = `
      <div class="theme-card glass-card ${SlideEditor.state.themeId === t.id ? 'selected' : ''}">
        <div class="theme-preview-box" style="background: linear-gradient(135deg, ${t.bg}, ${t.bg2}); color: ${t.text}; font-family: '${t.font}', sans-serif;">
          <span class="badge align-self-start" style="background:${t.accent}; color:#000;">${SlideEditor.escapeHtml(t.category)}</span>
          <div>
            <div class="fw-bold">${SlideEditor.escapeHtml(t.name)}</div>
            <small class="opacity-75">Aa Bb Cc • 16:9</small>
          </div>
        </div>
        <div class="p-2 px-3 d-flex justify-content-between align-items-center bg-dark">
          <small class="text-secondary">${SlideEditor.escapeHtml(t.font)}</small>
          <button type="button" class="btn btn-sm btn-outline-info py-0">Apply</button>
        </div>
      </div>
    `;
    col.onclick = () => {
      applyProfessionalTemplate(t.id);
      showToast(`Applied "${t.name}" template!`, 'success');
      showView('editor');
    };
    gallery.appendChild(col);
  });
}

function renderDashboard() {
  const container = document.getElementById('recentDecksContainer');
  if (!container) return;
  const saved = JSON.parse(localStorage.getItem('SLIDEFORGE_DECKS') || '[]');

  if (!saved.length) {
    container.innerHTML = `
      <div class="col-12">
        <div class="glass-card p-5 text-center">
          <i class="bi bi-folder2-open display-4 text-secondary mb-3"></i>
          <h5>No Saved Presentations Yet</h5>
          <p class="text-secondary">Generate an AI deck or click "Load Demo Deck" to explore the studio editor.</p>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  saved.forEach((deck, index) => {
    const theme = getThemeById(deck.themeId);
    const col = document.createElement('div');
    col.className = 'col-md-6 col-lg-4';
    col.innerHTML = `
      <div class="glass-card p-4 h-100 d-flex flex-column justify-content-between">
        <div>
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="badge" style="background:${theme.accent}; color:#000;">${deck.slides.length} Slides</span>
            <small class="text-secondary">${SlideEditor.escapeHtml(deck.language || 'English')}</small>
          </div>
          <h5 class="fw-bold mb-1">${SlideEditor.escapeHtml(deck.deckTitle)}</h5>
          <small class="text-secondary d-block mb-3">Updated: ${SlideEditor.escapeHtml(deck.updatedAt)}</small>
        </div>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-primary btn-sm flex-grow-1 btn-open-deck">Open in Editor</button>
          <button type="button" class="btn btn-outline-danger btn-sm btn-del-deck"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    `;
    col.querySelector('.btn-open-deck').onclick = async () => {
      setLoading(true, 'Opening Presentation...', 'Restoring slides and topic visuals');
      try {
        await SlideEditor.loadDeck(deck);
        showView('editor');
      } catch (err) {
        showToast(err?.message || 'Failed to open presentation in editor.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    col.querySelector('.btn-del-deck').onclick = () => {
      saved.splice(index, 1);
      localStorage.setItem('SLIDEFORGE_DECKS', JSON.stringify(saved));
      renderDashboard();
    };
    container.appendChild(col);
  });
}

async function runStartupCheck() {
  const health = await AIService.checkHealth();
  if (!health.ok) {
    showToast(health.message || 'API health check failed; using local slide builder.', 'warning');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  populateThemeSelectors();
  await SlideEditor.initDefaultDeck();
  applyProfessionalTemplate(DEFAULT_PROFESSIONAL_TEMPLATE_ID);
  await runStartupCheck();

  document.querySelectorAll('[data-view]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showView(el.dataset.view);
    });
  });

  const range = document.getElementById('slideCountRange');
  const autoCount = document.getElementById('slideCountAuto');
  const countBadge = document.getElementById('slideCountBadge');
  const getSlideCount = () => (autoCount.checked ? 'auto' : parseInt(range.value, 10));
  const refreshCountUi = () => {
    range.disabled = autoCount.checked;
    countBadge.textContent = autoCount.checked ? 'Auto' : `${range.value} Slides`;
  };
  range.addEventListener('input', refreshCountUi);
  autoCount.addEventListener('change', refreshCountUi);

  // Detect Hindi / Odia script in the topic when language is left on Auto.
  const detectLanguage = (text) => {
    const chosen = document.getElementById('languageSelect').value;
    if (chosen !== 'Auto') return chosen;
    if (/[\u0B00-\u0B7F]/.test(text)) return 'Odia';
    if (/[\u0900-\u097F]/.test(text)) return 'Hindi';
    return 'Auto';
  };

  document.querySelectorAll('#themeFilterGroup button').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#themeFilterGroup button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderThemeGallery(btn.dataset.filter);
    };
  });

  document.getElementById('btnLoadSampleDeck').onclick = async () => {
    setLoading(true, 'Loading Demo Deck...', 'Preparing sample slides and visuals');
    try {
      await SlideEditor.initDefaultDeck();
      applyProfessionalTemplate(DEFAULT_PROFESSIONAL_TEMPLATE_ID);
      showView('editor');
    } catch (err) {
      showToast(err?.message || 'Failed to load demo deck.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  document.getElementById('btnGenerateOutline').onclick = async () => {
    const topic = document.getElementById('promptInput').value.trim();
    if (!topic) return showToast('Please enter a presentation topic first.', 'warning');

    setLoading(true, 'Generating Structured Outline...', 'Planning slide flow from first to last');
    try {
      const res = await AIService.generateOutline({
        topic,
        category: document.getElementById('categorySelect').value,
        language: detectLanguage(topic),
        slideCount: getSlideCount(),
        tone: document.getElementById('toneSelect').value
      });
      if (res.warning) showToast(`AI unavailable (${res.warning}). Showing an offline outline.`, 'warning');
      cachedOutline = res.outline || [];
      const list = document.getElementById('outlineList');
      list.innerHTML = cachedOutline.map((item) => `<li class="mb-1">${SlideEditor.escapeHtml(item)}</li>`).join('');
      document.getElementById('outlinePreviewBox').classList.remove('d-none');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const runFullGeneration = async (useOutline = false) => {
    const topic = document.getElementById('promptInput').value.trim();
    if (!topic) return showToast('Please enter a presentation topic.', 'warning');

    const language = detectLanguage(topic);
    const themeSelection = document.getElementById('creatorThemeSelect').value || 'auto';

    setLoading(true, 'AI is building your presentation...', 'Researching the topic, designing slides, visuals and speaker notes (can take up to a minute)');
    try {
      const result = await AIService.generatePresentation({
        topic,
        category: document.getElementById('categorySelect').value,
        language,
        slideCount: getSlideCount(),
        tone: document.getElementById('toneSelect').value,
        themeId: themeSelection,
        outline: useOutline ? cachedOutline : null
      });

      const themeId = result.themeId || DEFAULT_PROFESSIONAL_TEMPLATE_ID;
      applyProfessionalTemplate(themeId);
      await SlideEditor.loadDeck({ ...result, language: language === 'Auto' ? 'English' : language, themeId });
      if (AIService.lastWarning) {
        showToast(`AI unavailable (${AIService.lastWarning}). Built with the offline slide builder.`, 'warning');
      } else {
        showToast('Your presentation is ready!', 'success');
      }
      showView('editor');
      if (document.getElementById('autoDownloadToggle').checked) {
        try { await AIService.exportToPptx(SlideEditor.state); }
        catch (e) { showToast(`Auto-download failed: ${e.message}. Use the Download .PPTX button.`, 'warning'); }
      }
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  document.getElementById('aiGeneratorForm').onsubmit = (e) => {
    e.preventDefault();
    runFullGeneration(false);
  };

  document.getElementById('btnGenerateFromOutline').onclick = () => runFullGeneration(true);

  document.getElementById('deckTitleInput').oninput = (e) => {
    SlideEditor.state.deckTitle = e.target.value;
    SlideEditor.renderCanvas(document.getElementById('liveSlideCanvas'), SlideEditor.getCurrentSlide(), true);
  };

  document.getElementById('editorThemeSelect').onchange = (e) => {
    applyProfessionalTemplate(e.target.value);
    SlideEditor.renderAll();
  };

  document.getElementById('editorFontSelect').onchange = (e) => {
    SlideEditor.state.fontFamily = e.target.value;
    SlideEditor.renderAll();
  };

  document.getElementById('slideLayoutSelect').onchange = (e) => {
    SlideEditor.getCurrentSlide().layout = e.target.value;
    SlideEditor.renderAll();
  };

  document.getElementById('slideTitleInput').oninput = (e) => {
    SlideEditor.getCurrentSlide().title = e.target.value;
    SlideEditor.renderThumbnails();
    SlideEditor.renderCanvas(document.getElementById('liveSlideCanvas'), SlideEditor.getCurrentSlide(), true);
  };

  document.getElementById('slideSubtitleInput').oninput = (e) => {
    SlideEditor.getCurrentSlide().subtitle = e.target.value;
    SlideEditor.renderCanvas(document.getElementById('liveSlideCanvas'), SlideEditor.getCurrentSlide(), true);
  };

  document.getElementById('slideBulletsInput').oninput = (e) => {
    SlideEditor.getCurrentSlide().bullets = e.target.value.split('\n').filter((line) => line.trim() !== '');
    SlideEditor.renderCanvas(document.getElementById('liveSlideCanvas'), SlideEditor.getCurrentSlide(), true);
  };

  document.getElementById('speakerNotesInput').oninput = (e) => {
    SlideEditor.getCurrentSlide().speakerNotes = e.target.value;
  };

  document.getElementById('slideImageUrlInput').oninput = (e) => {
    const s = SlideEditor.getCurrentSlide();
    s.imageUrl = e.target.value.trim();
    if (s.imageUrl && s.layout !== 'image-right') s.layout = 'image-right';
    SlideEditor.renderCanvas(document.getElementById('liveSlideCanvas'), s, true);
  };

  document.getElementById('slideImageUpload').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const s = SlideEditor.getCurrentSlide();
      s.imageUrl = ev.target.result;
      s.layout = 'image-right';
      SlideEditor.renderAll();
    };
    reader.readAsDataURL(file);
  };

  document.getElementById('btnAutoImage').onclick = async () => {
    const s = SlideEditor.getCurrentSlide();
    showToast('Finding a topic photo...', 'primary');
    AIService.photosDisabled = false;
    s.imageUrl = '';
    const kind = await AIService.ensureSlideImage(s, SlideEditor.state.currentIndex, {
      deckTitle: SlideEditor.state.deckTitle,
      themeId: SlideEditor.state.themeId
    });
    if (kind === 'diagram') showToast('No photo found, used a generated diagram instead.', 'warning');
    s.layout = 'image-right';
    SlideEditor.renderAll();
  };

  document.getElementById('slideBgColorPicker').oninput = (e) => {
    SlideEditor.getCurrentSlide().customBg = e.target.value;
    SlideEditor.renderAll();
  };

  document.getElementById('slideAccentColorPicker').oninput = (e) => {
    SlideEditor.getCurrentSlide().customAccent = e.target.value;
    SlideEditor.renderAll();
  };

  document.getElementById('btnResetSlideColors').onclick = () => {
    const s = SlideEditor.getCurrentSlide();
    s.customBg = null;
    s.customAccent = null;
    SlideEditor.renderAll();
  };

  document.getElementById('btnAddSlide').onclick = () => SlideEditor.addSlide();
  document.getElementById('btnDuplicateSlide').onclick = () => SlideEditor.duplicateSlide();
  document.getElementById('btnDeleteSlide').onclick = () => SlideEditor.deleteSlide();
  document.getElementById('btnMoveSlideUp').onclick = () => SlideEditor.moveSlide(-1);
  document.getElementById('btnMoveSlideDown').onclick = () => SlideEditor.moveSlide(1);
  document.getElementById('btnSaveDeck').onclick = () => SlideEditor.saveToLocalStorage();

  const handleAiTransform = async (mode) => {
    const slide = SlideEditor.getCurrentSlide();
    setLoading(true, `AI ${mode.toUpperCase()} in progress...`, 'Refining slide copy');
    try {
      const updated = await AIService.transformSlideText(slide, mode, SlideEditor.state.language);
      slide.title = updated.title || slide.title;
      slide.subtitle = updated.subtitle || slide.subtitle;
      slide.bullets = updated.bullets || slide.bullets;
      SlideEditor.renderAll();
      if (updated.warning) showToast(`AI unavailable (${updated.warning}). Applied a basic local cleanup.`, 'warning');
      else showToast(`Slide ${mode} complete!`, 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  document.getElementById('btnAiRewrite').onclick = () => handleAiTransform('rewrite');
  document.getElementById('btnAiSummarize').onclick = () => handleAiTransform('summarize');
  document.getElementById('btnAiGrammar').onclick = () => handleAiTransform('grammar');

  document.getElementById('btnExportPptx').onclick = async () => {
    setLoading(true, 'Building Properly Sized .PPTX File...', 'Formatting 13.333" x 7.5" widescreen slides');
    try {
      await AIService.exportToPptx(SlideEditor.state);
      showToast('PowerPoint (.pptx) downloaded!', 'success');
    } catch (err) {
      showToast('PPTX Export failed: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  document.getElementById('btnExportPdf').onclick = async () => {
    setLoading(true, 'Rendering High-Res PDF...', 'Exporting 16:9 slides to PDF');
    try {
      await PDFExporter.exportToPdf(SlideEditor.state);
      showToast('PDF downloaded!', 'success');
    } catch (err) {
      showToast('PDF Export failed: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const presenterModal = document.getElementById('fullscreenPresenter');
  const renderPresenterSlide = () => {
    const total = SlideEditor.state.slides.length;
    document.getElementById('presenterCounter').textContent = `${presenterIndex + 1} / ${total}`;
    const stage = document.getElementById('presenterCanvas');
    stage.innerHTML = '<div class="slide-canvas-16-9 h-100"></div>';
    SlideEditor.renderCanvas(stage.firstChild, SlideEditor.state.slides[presenterIndex], false);
  };

  document.getElementById('btnPresentMode').onclick = () => {
    presenterIndex = SlideEditor.state.currentIndex;
    presenterModal.classList.remove('d-none');
    renderPresenterSlide();
  };

  document.getElementById('btnExitPresent').onclick = () => presenterModal.classList.add('d-none');
  document.getElementById('btnPrevPresent').onclick = () => {
    if (presenterIndex > 0) { presenterIndex--; renderPresenterSlide(); }
  };
  document.getElementById('btnNextPresent').onclick = () => {
    if (presenterIndex < SlideEditor.state.slides.length - 1) { presenterIndex++; renderPresenterSlide(); }
  };

  document.addEventListener('keydown', (e) => {
    if (presenterModal.classList.contains('d-none')) return;
    if (e.key === 'Escape') presenterModal.classList.add('d-none');
    if (e.key === 'ArrowRight') document.getElementById('btnNextPresent').click();
    if (e.key === 'ArrowLeft') document.getElementById('btnPrevPresent').click();
  });
});
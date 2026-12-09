let cachedOutline = null;
let presenterIndex = 0;

function showView(viewName) {
  document.querySelectorAll('.app-view').forEach(sec => sec.classList.add('d-none'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.remove('d-none');

  document.querySelectorAll('.nav-link[data-view]').forEach(btn => {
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
  const creatorSel = document.getElementById('creatorThemeSelect');
  const editorSel = document.getElementById('editorThemeSelect');
  if (creatorSel) creatorSel.value = selectedTheme.id;
  if (editorSel) editorSel.value = selectedTheme.id;
}

function populateThemeSelectors() {
  const creatorSel = document.getElementById('creatorThemeSelect');
  const editorSel = document.getElementById('editorThemeSelect');
  if (!creatorSel || !editorSel) return;

  creatorSel.innerHTML = '';
  editorSel.innerHTML = '';

  PPT_THEMES.forEach(t => {
    const opt1 = new Option(`${t.name} (${t.category})`, t.id);
    const opt2 = new Option(`${t.name}`, t.id);
    creatorSel.add(opt1);
    editorSel.add(opt2);
  });

  applyProfessionalTemplate(DEFAULT_PROFESSIONAL_TEMPLATE_ID);
  renderThemeGallery('all');
}

function renderThemeGallery(filter) {
  const gallery = document.getElementById('themeGalleryGrid');
  if (!gallery) return;
  gallery.innerHTML = '';

  const filtered = filter === 'all' ? PPT_THEMES : PPT_THEMES.filter(t => t.category === filter);
  filtered.forEach(t => {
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
    col.querySelector('.btn-open-deck').onclick = () => {
      SlideEditor.loadDeck(deck);
      showView('editor');
    };
    col.querySelector('.btn-del-deck').onclick = () => {
      saved.splice(index, 1);
      localStorage.setItem('SLIDEFORGE_DECKS', JSON.stringify(saved));
      renderDashboard();
    };
    container.appendChild(col);
  });
}

async function runStartupApiCheck() {
  const result = await AIService.checkApiConnection();
  if (!result.ok) {
    console.info('Startup engine status: - app.js:157', result.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  AIService.initKey();
  populateThemeSelectors();
  SlideEditor.initDefaultDeck();
  applyProfessionalTemplate(DEFAULT_PROFESSIONAL_TEMPLATE_ID);
  runStartupApiCheck();

  // Navigation Links
  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showView(el.dataset.view);
    });
  });

  // Slide Count Slider
  const range = document.getElementById('slideCountRange');
  range.addEventListener('input', () => {
    document.getElementById('slideCountBadge').textContent = `${range.value} Slides`;
  });

  // Theme Filter Buttons
  document.querySelectorAll('#themeFilterGroup button').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('#themeFilterGroup button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderThemeGallery(btn.dataset.filter);
    };
  });

  // Load Demo Deck
  document.getElementById('btnLoadSampleDeck').onclick = () => {
    SlideEditor.initDefaultDeck();
    applyProfessionalTemplate(DEFAULT_PROFESSIONAL_TEMPLATE_ID);
    showView('editor');
  };

  // Generate Outline First
  document.getElementById('btnGenerateOutline').onclick = async () => {
    const topic = document.getElementById('promptInput').value.trim();
    if (!topic) return showToast('Please enter a presentation topic first.', 'warning');

    setLoading(true, 'Generating Structured Outline...', 'Planning slide flow from first to last');
    try {
      const res = await AIService.generateOutline({
        topic,
        category: document.getElementById('categorySelect').value,
        language: document.getElementById('languageSelect').value,
        slideCount: parseInt(range.value, 10),
        tone: document.getElementById('toneSelect').value
      });
      cachedOutline = res.outline || [];
      const list = document.getElementById('outlineList');
      list.innerHTML = cachedOutline.map(item => `<li class="mb-1">${SlideEditor.escapeHtml(item)}</li>`).join('');
      document.getElementById('outlinePreviewBox').classList.remove('d-none');
    } catch (err) {
      console.error('Outline generation error: - app.js:217', err);
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Generate Full Presentation
  const runFullGeneration = async (useOutline = false) => {
    const topic = document.getElementById('promptInput').value.trim();
    if (!topic) return showToast('Please enter a presentation topic.', 'warning');

    const language = document.getElementById('languageSelect').value;
    const themeId = document.getElementById('creatorThemeSelect').value || DEFAULT_PROFESSIONAL_TEMPLATE_ID;

    setLoading(true, `Building ${range.value}-Slide Presentation in ${language}...`, 'Generating ordered slides, topic visuals, and speaker notes');
    try {
      const result = await AIService.generatePresentation({
        topic,
        category: document.getElementById('categorySelect').value,
        language,
        slideCount: parseInt(range.value, 10),
        tone: document.getElementById('toneSelect').value,
        themeId,
        outline: useOutline ? cachedOutline : null
      });

      applyProfessionalTemplate(themeId);
      SlideEditor.loadDeck({ ...result, language, themeId });
      showToast('Presentation generated with template and topic visuals!', 'success');
      showView('editor');
    } catch (err) {
      console.error('Presentation generation error: - app.js:249', err);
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

  // Editor Inputs & Live Sync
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
    SlideEditor.getCurrentSlide().bullets = e.target.value.split('\n').filter(line => line.trim() !== '');
    SlideEditor.renderCanvas(document.getElementById('liveSlideCanvas'), SlideEditor.getCurrentSlide(), true);
  };

  document.getElementById('speakerNotesInput').oninput = (e) => {
    SlideEditor.getCurrentSlide().speakerNotes = e.target.value;
  };

  document.getElementById('slideImageUrlInput').oninput = (e) => {
    const val = e.target.value.trim();
    const s = SlideEditor.getCurrentSlide();
    s.imageUrl = val;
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

  document.getElementById('btnAutoImage').onclick = () => {
    const s = SlideEditor.getCurrentSlide();
    s.imageUrl = AIService.generateTopicVisualDataUrl({
      topic: SlideEditor.state.deckTitle,
      slideTitle: s.title,
      visualSuggestion: s.visualSuggestion,
      imageKeyword: s.imageKeyword,
      slideIndex: SlideEditor.state.currentIndex,
      themeId: SlideEditor.state.themeId
    });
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

  // Slide Management Buttons
  document.getElementById('btnAddSlide').onclick = () => SlideEditor.addSlide();
  document.getElementById('btnDuplicateSlide').onclick = () => SlideEditor.duplicateSlide();
  document.getElementById('btnDeleteSlide').onclick = () => SlideEditor.deleteSlide();
  document.getElementById('btnMoveSlideUp').onclick = () => SlideEditor.moveSlide(-1);
  document.getElementById('btnMoveSlideDown').onclick = () => SlideEditor.moveSlide(1);
  document.getElementById('btnSaveDeck').onclick = () => SlideEditor.saveToLocalStorage();

  // AI Slide Transformations
  const handleAiTransform = async (mode) => {
    const slide = SlideEditor.getCurrentSlide();
    setLoading(true, `AI ${mode.toUpperCase()} in progress...`, 'Refining slide copy');
    try {
      const updated = await AIService.transformSlideText(slide, mode, SlideEditor.state.language);
      slide.title = updated.title || slide.title;
      slide.subtitle = updated.subtitle || slide.subtitle;
      slide.bullets = updated.bullets || slide.bullets;
      SlideEditor.renderAll();
      showToast(`Slide ${mode} complete!`, 'success');
    } catch (err) {
      console.error('AI transform error: - app.js:376', err);
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  document.getElementById('btnAiRewrite').onclick = () => handleAiTransform('rewrite');
  document.getElementById('btnAiSummarize').onclick = () => handleAiTransform('summarize');
  document.getElementById('btnAiGrammar').onclick = () => handleAiTransform('grammar');

  // Exports (.PPTX and .PDF)
  document.getElementById('btnExportPptx').onclick = async () => {
    setLoading(true, 'Building Editable .PPTX File...', 'Packaging 16:9 widescreen slides & speaker notes');
    try {
      await PPTGenerator.buildAndDownload(SlideEditor.state);
      showToast('PowerPoint (.pptx) downloaded!', 'success');
    } catch (err) {
      console.error('PPTX export error: - app.js:394', err);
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
      console.error('PDF export error: - app.js:407', err);
      showToast('PDF Export failed: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Fullscreen Presentation Mode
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

const SlideEditor = {
  state: {
    deckTitle: 'AI Innovation Strategy 2026',
    language: 'English',
    themeId: 'corporate-navy',
    fontFamily: 'Inter',
    currentIndex: 0,
    slides: []
  },

  reindexSlides() {
    if (!Array.isArray(this.state.slides) || this.state.slides.length === 0) {
      this.state.currentIndex = 0;
      return;
    }
    this.state.currentIndex = Math.max(
      0,
      Math.min(this.state.currentIndex, this.state.slides.length - 1)
    );
    this.state.slides.forEach((slide, index) => {
      slide.slideNumber = index + 1;
      if (!Array.isArray(slide.bullets)) slide.bullets = [];
    });
  },

  async initDefaultDeck() {
    const topic = 'AI-Powered Enterprise Transformation';
    this.state.deckTitle = topic;
    const visualUrl = await AIService.generateTopicVisualDataUrl({
      topic,
      slideTitle: 'Three Drivers of Modern AI Adoption',
      visualSuggestion: 'Three Pillars of Enterprise AI Adoption',
      imageKeyword: 'AI Adoption Pillars',
      slideIndex: 1,
      themeId: this.state.themeId
    });

    this.state.slides = [
      {
        id: 'slide-1',
        slideNumber: 1,
        layout: 'title',
        tag: '01 • EXECUTIVE BRIEFING',
        title: topic,
        subtitle: 'Scalable Automation, Multilingual Workflows & Strategic ROI',
        bullets: ['Enterprise Strategy', '16:9 Widescreen Deck', '2026 Edition'],
        visualSuggestion: 'Executive cover slide',
        imageKeyword: 'enterprise ai strategy',
        imageUrl: '',
        speakerNotes: 'Welcome everyone. Today we examine how AI transforms enterprise workflows.',
        customBg: null,
        customAccent: null
      },
      {
        id: 'slide-2',
        slideNumber: 2,
        layout: 'image-right',
        tag: '02 • CORE PILLARS',
        title: 'Three Drivers of Modern AI Adoption',
        subtitle: 'Operational speed paired with domain-specific intelligence',
        bullets: [
          'Workflow Velocity: Automated synthesis speeds up delivery',
          'Multilingual Reach: Support across English, Hindi, and Odia',
          'Governance & Control: Human-in-the-loop slide editing',
          'Seamless Delivery: Direct export to native PowerPoint and PDF'
        ],
        visualSuggestion: 'Three Pillars of Enterprise AI Adoption',
        imageKeyword: 'AI Adoption Pillars',
        imageUrl: visualUrl,
        speakerNotes: 'Highlight the measurable efficiency gains across content and operations.',
        customBg: null,
        customAccent: null
      },
      {
        id: 'slide-3',
        slideNumber: 3,
        layout: 'conclusion',
        tag: '03 • NEXT STEPS',
        title: 'Implementation Roadmap & Q&A',
        subtitle: 'Ready to deploy across your organization',
        bullets: ['Phase 1: Pilot', 'Phase 2: Team Rollout', 'Phase 3: Scale'],
        visualSuggestion: 'Closing roadmap summary',
        imageKeyword: 'Strategic Roadmap',
        imageUrl: '',
        speakerNotes: 'Open the floor for questions and immediate next steps.',
        customBg: null,
        customAccent: null
      }
    ];
    this.state.currentIndex = 0;
    this.reindexSlides();
    this.renderAll();
  },

  async loadDeck(deckData) {
    this.state.deckTitle = deckData.deckTitle || 'Untitled Presentation';
    this.state.language = deckData.language || 'English';
    this.state.themeId = deckData.themeId || this.state.themeId;
    if (deckData.fontFamily) this.state.fontFamily = deckData.fontFamily;
    this.state.slides = Array.isArray(deckData.slides) && deckData.slides.length ? deckData.slides : [];

    if (!this.state.slides.length) {
      await this.initDefaultDeck();
      return;
    }

    if (typeof AIService?.attachImages === 'function') {
      AIService.photosDisabled = false;
      await AIService.attachImages(this.state.slides, { deckTitle: this.state.deckTitle, themeId: this.state.themeId });
    }

    this.state.currentIndex = 0;
    this.reindexSlides();
    this.renderAll();
    this.saveToLocalStorage();
  },

  getCurrentSlide() {
    this.reindexSlides();
    return this.state.slides[this.state.currentIndex];
  },

  formatBulletHtml(text, accent) {
    const safe = this.escapeHtml(text);
    const colonIdx = safe.indexOf(':');
    if (colonIdx > 0 && colonIdx < 38) {
      return `<strong style="color:${accent};">${safe.slice(0, colonIdx + 1)}</strong>${safe.slice(colonIdx + 1)}`;
    }
    return safe;
  },

  renderAll() {
    this.reindexSlides();
    const slide = this.getCurrentSlide();
    if (!slide) return;

    document.getElementById('deckTitleInput').value = this.state.deckTitle;
    document.getElementById('editorThemeSelect').value = this.state.themeId;
    document.getElementById('editorFontSelect').value = this.state.fontFamily;
    document.getElementById('totalSlidesCount').textContent = this.state.slides.length;
    document.getElementById('currentSlideIndicator').textContent =
      `Slide ${this.state.currentIndex + 1} of ${this.state.slides.length}`;

    this.renderThumbnails();
    this.renderCanvas(document.getElementById('liveSlideCanvas'), slide, true);
    this.syncPropertiesPanel();
  },

  renderThumbnails() {
    this.reindexSlides();
    const list = document.getElementById('slideThumbnailsList');
    if (!list) return;
    list.innerHTML = '';

    this.state.slides.forEach((slide, idx) => {
      const div = document.createElement('div');
      div.className = `slide-thumb ${idx === this.state.currentIndex ? 'active' : ''}`;
      div.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-1">
          <span class="badge bg-secondary">${idx + 1}</span>
          <small class="text-info text-uppercase" style="font-size:0.65rem;">${this.escapeHtml(slide.layout)}</small>
        </div>
        <div class="fw-semibold text-truncate small">${this.escapeHtml(slide.title)}</div>
      `;
      div.onclick = () => {
        this.state.currentIndex = idx;
        this.renderAll();
      };
      list.appendChild(div);
    });
  },

  renderCanvas(container, slide, editable = false) {
    if (!slide || !container) return;
    const theme = getThemeById(this.state.themeId);
    const bg = slide.customBg || `linear-gradient(135deg, ${theme.bg} 0%, ${theme.bg2} 100%)`;
    const accent = slide.customAccent || theme.accent;
    const bullets = Array.isArray(slide.bullets) ? slide.bullets : [];

    container.style.background = bg;
    container.style.color = theme.text;
    container.style.fontFamily = `'${this.state.fontFamily}', 'Noto Sans Devanagari', 'Noto Sans Oriya', sans-serif`;

    const bulletsHtml = bullets.map((b) => `<li>${this.formatBulletHtml(b, accent)}</li>`).join('');
    let bodyHtml = '';

    if (slide.layout === 'title' || slide.layout === 'conclusion') {
      bodyHtml = `
        <div class="my-auto text-center px-4">
          <div class="d-inline-block px-3 py-1 rounded-pill mb-3 fw-bold" style="background:${accent}22; color:${accent}; border:1px solid ${accent}55; font-size:0.75rem; letter-spacing:1.4px;">
            ${this.escapeHtml(slide.tag)}
          </div>
          <h1 class="slide-heading display-5 fw-bold mb-3" ${editable ? 'contenteditable="true" data-field="title"' : ''}>${this.escapeHtml(slide.title)}</h1>
          <div class="mx-auto mb-3" style="width:72px; height:4px; border-radius:4px; background:${accent};"></div>
          <p class="lead opacity-75 mb-4 mx-auto" style="max-width:78%;" ${editable ? 'contenteditable="true" data-field="subtitle"' : ''}>${this.escapeHtml(slide.subtitle)}</p>
          <div class="d-flex justify-content-center gap-2 flex-wrap">
            ${bullets.map((b) => `<span class="badge px-3 py-2" style="background:${accent}20; color:${theme.text}; border:1px solid ${accent}66;">${this.escapeHtml(b)}</span>`).join('')}
          </div>
        </div>
      `;
    } else if (slide.layout === 'two-column') {
      const mid = Math.ceil(bullets.length / 2);
      const col1 = bullets.slice(0, mid).map((b) => `<li>${this.formatBulletHtml(b, accent)}</li>`).join('');
      const col2 = bullets.slice(mid).map((b) => `<li>${this.formatBulletHtml(b, accent)}</li>`).join('');
      bodyHtml = `
        <div>
          <div class="slide-tag mb-1" style="color:${accent}">${this.escapeHtml(slide.tag)}</div>
          <h2 class="slide-heading mb-1" ${editable ? 'contenteditable="true" data-field="title"' : ''}>${this.escapeHtml(slide.title)}</h2>
          <p class="opacity-75 small mb-2">${this.escapeHtml(slide.subtitle)}</p>
        </div>
        <div class="row g-3 my-auto">
          <div class="col-6">
            <div class="p-3 rounded-3 h-100" style="background:rgba(255,255,255,0.05); border-top:3px solid ${accent};">
              <ul class="slide-bullets mb-0">${col1}</ul>
            </div>
          </div>
          <div class="col-6">
            <div class="p-3 rounded-3 h-100" style="background:rgba(255,255,255,0.05); border-top:3px solid ${accent};">
              <ul class="slide-bullets mb-0">${col2}</ul>
            </div>
          </div>
        </div>
      `;
    } else if (slide.layout === 'image-right') {
      bodyHtml = `
        <div class="row align-items-center h-100 g-4">
          <div class="col-7">
            <div class="slide-tag mb-1" style="color:${accent}">${this.escapeHtml(slide.tag)}</div>
            <h2 class="slide-heading mb-1" ${editable ? 'contenteditable="true" data-field="title"' : ''}>${this.escapeHtml(slide.title)}</h2>
            <p class="opacity-75 small mb-3">${this.escapeHtml(slide.subtitle)}</p>
            <ul class="slide-bullets mb-0">${bulletsHtml}</ul>
          </div>
          <div class="col-5 text-center">
            ${slide.imageUrl ? `<img src="${this.escapeHtml(slide.imageUrl)}" class="slide-image-box shadow-lg" style="border:1px solid ${accent}55;" alt="${this.escapeHtml(slide.title)}" />` : ''}
            ${slide.imageUrl && slide.imageCredit ? `<div class="opacity-50 mt-1 text-end" style="font-size:0.55rem;">${this.escapeHtml(slide.imageCredit)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (slide.layout === 'quote') {
      const quoteAuthor = slide.subtitle || bullets[0] || '';
      bodyHtml = `
        <div class="my-auto px-4 py-3 rounded-3 border-start border-4" style="background:rgba(255,255,255,0.04); border-color:${accent} !important;">
          <div class="slide-tag mb-2" style="color:${accent}">${this.escapeHtml(slide.tag)}</div>
          <blockquote class="fs-3 fw-bold fst-italic mb-3">"${this.escapeHtml(slide.title)}"</blockquote>
          <p class="lead opacity-75 mb-0" style="color:${accent};">— ${this.escapeHtml(quoteAuthor)}</p>
        </div>
      `;
    } else {
      bodyHtml = `
        <div>
          <div class="slide-tag mb-1" style="color:${accent}">${this.escapeHtml(slide.tag)}</div>
          <h2 class="slide-heading mb-1" ${editable ? 'contenteditable="true" data-field="title"' : ''}>${this.escapeHtml(slide.title)}</h2>
          <p class="opacity-75 small mb-2">${this.escapeHtml(slide.subtitle)}</p>
        </div>
        <div class="my-auto p-3 rounded-3" style="background:rgba(255,255,255,0.04); border-left:4px solid ${accent};">
          <ul class="slide-bullets mb-0">${bulletsHtml}</ul>
        </div>
      `;
    }

    container.innerHTML = `
      <div style="position:absolute; top:0; left:0; right:0; height:5px; background:${accent};"></div>
      ${bodyHtml}
      <div class="d-flex justify-content-between align-items-center pt-2 opacity-60 small" style="font-size:0.72rem; border-top:1px solid rgba(255,255,255,0.08);">
        <span>${this.escapeHtml(this.state.deckTitle)}</span>
        <span>${(slide.slideNumber || this.state.currentIndex + 1)} / ${this.state.slides.length}</span>
      </div>
    `;

    if (editable) {
      container.querySelectorAll('[contenteditable="true"]').forEach((el) => {
        el.addEventListener('blur', (e) => {
          const field = e.target.dataset.field;
          if (field) {
            slide[field] = e.target.innerText.trim();
            this.renderThumbnails();
            this.syncPropertiesPanel();
          }
        });
      });
    }
  },

  syncPropertiesPanel() {
    const slide = this.getCurrentSlide();
    if (!slide) return;
    document.getElementById('slideLayoutSelect').value = slide.layout;
    document.getElementById('slideTitleInput').value = slide.title || '';
    document.getElementById('slideSubtitleInput').value = slide.subtitle || '';
    document.getElementById('slideBulletsInput').value = (slide.bullets || []).join('\n');

    const imgInput = document.getElementById('slideImageUrlInput');
    if (slide.imageUrl && slide.imageUrl.startsWith('data:')) {
      imgInput.value = '';
      imgInput.placeholder = '[Generated / Uploaded Image Active]';
    } else {
      imgInput.value = slide.imageUrl || '';
      imgInput.placeholder = 'https://... or upload below';
    }

    document.getElementById('speakerNotesInput').value = slide.speakerNotes || '';
    document.getElementById('visualSuggestionHint').textContent =
      slide.visualSuggestion ? `AI Visual Cue: ${slide.visualSuggestion}` : '';
  },

  async addSlide() {
    const nextIdx = this.state.currentIndex + 1;
    const visualUrl = await AIService.generateTopicVisualDataUrl({
      topic: this.state.deckTitle,
      slideTitle: 'New Slide Title',
      visualSuggestion: `${this.state.deckTitle} — Key Concept`,
      imageKeyword: `${this.state.deckTitle} concept`,
      slideIndex: nextIdx,
      themeId: this.state.themeId
    });
    const newSlide = {
      id: `slide-${Date.now()}`,
      slideNumber: nextIdx + 1,
      layout: 'image-right',
      tag: `${String(nextIdx + 1).padStart(2, '0')} • SECTION`,
      title: 'New Slide Title',
      subtitle: 'Add a concise subtitle here',
      bullets: ['Key Insight: Supporting detail', 'Action Step: Clear next milestone'],
      visualSuggestion: `${this.state.deckTitle} — Key Concept`,
      imageKeyword: `${this.state.deckTitle} concept`,
      imageUrl: visualUrl,
      speakerNotes: '',
      customBg: null,
      customAccent: null
    };
    this.state.slides.splice(nextIdx, 0, newSlide);
    this.state.currentIndex = nextIdx;
    this.reindexSlides();
    this.renderAll();
  },

  duplicateSlide() {
    const current = this.getCurrentSlide();
    if (!current) return;
    const clone = JSON.parse(JSON.stringify(current));
    clone.id = `slide-${Date.now()}`;
    clone.title = `${clone.title} (Copy)`;
    const insertAt = this.state.currentIndex + 1;
    this.state.slides.splice(insertAt, 0, clone);
    this.state.currentIndex = insertAt;
    this.reindexSlides();
    this.renderAll();
  },

  deleteSlide() {
    if (this.state.slides.length <= 1) {
      showToast('A presentation must have at least 1 slide.', 'warning');
      return;
    }
    this.state.slides.splice(this.state.currentIndex, 1);
    this.state.currentIndex = Math.max(0, this.state.currentIndex - 1);
    this.reindexSlides();
    this.renderAll();
  },

  moveSlide(direction) {
    const idx = this.state.currentIndex;
    const target = idx + direction;
    if (target < 0 || target >= this.state.slides.length) return;
    const temp = this.state.slides[idx];
    this.state.slides[idx] = this.state.slides[target];
    this.state.slides[target] = temp;
    this.state.currentIndex = target;
    this.reindexSlides();
    this.renderAll();
  },

  saveToLocalStorage() {
    this.reindexSlides();

    const lightweightSlides = this.state.slides.map((s) => ({
      ...s,
      imageUrl: s.imageUrl && String(s.imageUrl).startsWith('data:') ? '' : (s.imageUrl || '')
    }));

    const deckRecord = {
      id: `${this.state.deckTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'deck'}-${Date.now()}`,
      deckTitle: this.state.deckTitle,
      language: this.state.language,
      themeId: this.state.themeId,
      fontFamily: this.state.fontFamily,
      slides: lightweightSlides,
      updatedAt: new Date().toLocaleString()
    };

    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem('SLIDEFORGE_DECKS') || '[]');
      if (!Array.isArray(saved)) saved = [];
    } catch (_) {
      saved = [];
    }

    const existingIdx = saved.findIndex((d) => d.deckTitle === deckRecord.deckTitle);
    if (existingIdx >= 0) saved[existingIdx] = deckRecord;
    else saved.unshift(deckRecord);

    saved = saved.slice(0, 5);

    for (let limit = saved.length; limit >= 0; limit--) {
      try {
        const candidate = limit === 0 ? [deckRecord] : saved.slice(0, limit);
        localStorage.setItem('SLIDEFORGE_DECKS', JSON.stringify(candidate));
        if (typeof showToast === 'function') {
          showToast('Presentation saved to Dashboard!', 'success');
        }
        return;
      } catch (_) {
        if (limit === 0 && typeof showToast === 'function') {
          showToast('Storage full: deck kept in active editor session.', 'warning');
        }
      }
    }
  },

  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
};
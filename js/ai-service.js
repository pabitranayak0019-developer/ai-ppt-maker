const DEFAULT_PROFESSIONAL_TEMPLATE_ID = 'corporate-navy';

// The Gemini key lives ONLY on the server (GEMINI_API_KEY env var). The browser never sees it.
const AIService = {
  // POST JSON to our own /api routes with a client-side timeout.
  async callApi(path, payload, timeoutMs = 58000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const err = new Error((data && data.error) || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    } catch (err) {
      if (err?.name === 'AbortError') throw new Error('The AI request timed out. Try fewer slides.');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },

  async checkHealth() {
    try {
      const res = await fetch('/api/health');
      if (!res.ok) return { ok: false, message: 'AI backend not reachable — using the offline slide builder.' };
      const data = await res.json();
      if (!data.apiKeyConfigured) {
        return { ok: false, message: 'GEMINI_API_KEY is not set on the server — using the offline slide builder.' };
      }
      return data;
    } catch (_) {
      return { ok: false, message: 'AI backend not reachable (static mode) — using the offline slide builder.' };
    }
  },

  hashString(str) {
    let hash = 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      hash = ((hash << 5) - hash) + s.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  },

  extractTopicKeywords(topic) {
    const stopWords = new Set([
      'the', 'and', 'for', 'with', 'from', 'into', 'about', 'what', 'how',
      'why', 'when', 'where', 'which', 'using', 'used', 'a', 'an', 'of', 'in', 'on', 'to'
    ]);
    const cleaned = String(topic || '')
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 2 && !stopWords.has(w.toLowerCase()));

    return cleaned.length ? cleaned : [String(topic || 'Topic').trim() || 'Topic'];
  },

  buildTopicAngles(topic, category) {
    const keywords = this.extractTopicKeywords(topic);
    const primary = keywords[0] || topic;
    const secondary = keywords[1] || category || 'Core System';
    const tertiary = keywords[2] || 'Applications';

    return [
      {
        angle: `Fundamentals & Scope of ${topic}`,
        shortLabel: `${primary} Overview`,
        focusA: `${primary} Definition: Core principles and scope within ${topic}`,
        focusB: `${secondary} Role: How ${secondary} shapes real outcomes`,
        focusC: `Practical Context: Why ${topic} matters across ${category}`
      },
      {
        angle: `How ${topic} Works in Practice`,
        shortLabel: `${secondary} Workflow`,
        focusA: `Input & Setup: Gathering data and defining objectives for ${topic}`,
        focusB: `Processing & Execution: Applying ${secondary} and ${tertiary} methods`,
        focusC: `Output & Review: Validating results against accuracy and quality goals`
      },
      {
        angle: `Key Benefits & Real-World Use Cases of ${topic}`,
        shortLabel: `${tertiary} Use Cases`,
        focusA: `Operational Efficiency: Automating repetitive tasks in ${topic}`,
        focusB: `Decision Support: Turning insights around ${primary} into action`,
        focusC: `Sector Impact: High-value scenarios in ${category} and beyond`
      },
      {
        angle: `Challenges, Risks & Solutions in ${topic}`,
        shortLabel: `${primary} Risks`,
        focusA: `Data & Quality Gaps: Incomplete or biased inputs affecting ${topic}`,
        focusB: `Integration & Cost: Balancing ${secondary} complexity with budget`,
        focusC: `Safeguards: Testing, governance, and human oversight for ${topic}`
      },
      {
        angle: `Future Trends & Strategic Roadmap for ${topic}`,
        shortLabel: `${topic} Future`,
        focusA: `Emerging Shifts: Next-generation capabilities around ${tertiary}`,
        focusB: `Skill & Tool Readiness: Building capability for ${topic}`,
        focusC: `Action Plan: Immediate steps to adopt ${topic} responsibly`
      }
    ];
  },

  async generateTopicVisualDataUrl({
    topic,
    slideTitle,
    visualSuggestion,
    imageKeyword,
    slideIndex = 0,
    themeId = DEFAULT_PROFESSIONAL_TEMPLATE_ID
  }) {
    const theme =
      typeof getThemeById === 'function'
        ? getThemeById(themeId)
        : { bg: '#0f172a', bg2: '#1e293b', text: '#f8fafc', accent: '#38bdf8' };

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const accent = theme.accent || '#38bdf8';
    const textColor = theme.text || '#f8fafc';
    const grad = ctx.createLinearGradient(0, 0, 1280, 720);
    grad.addColorStop(0, theme.bg2 || '#1e293b');
    grad.addColorStop(1, theme.bg || '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 64; x < 1280; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 720);
      ctx.stroke();
    }
    for (let y = 64; y < 720; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }

    const keywords = this.extractTopicKeywords(`${imageKeyword || ''} ${slideTitle || ''} ${topic || ''}`);
    const tagLabel = String(imageKeyword || slideTitle || topic || 'TOPIC VISUAL').toUpperCase().slice(0, 46);

    ctx.fillStyle = `${accent}24`;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    this.roundRectPath(ctx, 72, 60, 620, 48, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText(`●  ${tagLabel}`, 96, 91);

    const cards = [
      { heading: keywords[0] || topic, detail: `Core focus of ${slideTitle || topic}` },
      { heading: keywords[1] || 'Mechanism', detail: `How it operates in ${topic}` },
      { heading: keywords[2] || 'Outcome', detail: `Practical impact & value` }
    ];

    cards.forEach((card, i) => {
      const x = 72 + i * 384;
      const y = 165;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = i === 0 ? accent : `${accent}88`;
      ctx.lineWidth = 2.5;
      this.roundRectPath(ctx, x, y, 360, 360, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = 'bold 28px Inter, sans-serif';
      ctx.fillText(String(card.heading).slice(0, 18), x + 28, y + 72);

      ctx.fillStyle = textColor;
      ctx.font = '22px Inter, sans-serif';
      ctx.fillText(String(card.detail).slice(0, 28), x + 28, y + 132);

      ctx.fillStyle = `${accent}55`;
      this.roundRectPath(ctx, x + 28, y + 185, 300, 14, 7);
      ctx.fill();
    });

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 1.5;
    this.roundRectPath(ctx, 72, 575, 1136, 76, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(String(visualSuggestion || slideTitle || topic || '').slice(0, 96), 98, 620);

    return canvas.toDataURL('image/png');
  },

  roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  },

  buildFallbackOutline({ topic, category, slideCount }) {
    const cleanTopic = String(topic || 'Presentation Topic').trim() || 'Presentation Topic';
    const count = Math.max(5, Math.min(50, parseInt(slideCount, 10) || 10));
    const angles = this.buildTopicAngles(cleanTopic, category);
    const outline = [`Slide 1: ${cleanTopic} — Introduction & Key Scope`];

    for (let i = 1; i < count - 1; i++) {
      const picked = angles[(i - 1) % angles.length];
      const extraNote = i >= angles.length ? ` (Part ${Math.floor((i - 1) / angles.length) + 1})` : '';
      outline.push(`Slide ${i + 1}: ${picked.angle}${extraNote}`);
    }

    if (count > 1) {
      outline.push(`Slide ${count}: ${cleanTopic} — Summary & Key Takeaways`);
    }

    return { title: `${cleanTopic} — Presentation`, outline };
  },

  buildFallbackPresentation({ topic, category, language, slideCount, tone, outline }) {
    const cleanTopic = String(topic || 'Presentation Topic').trim() || 'Presentation Topic';
    const count = Math.max(5, Math.min(50, parseInt(slideCount, 10) || 10));
    const outlineList = Array.isArray(outline) && outline.length
      ? outline
      : this.buildFallbackOutline({ topic: cleanTopic, category, slideCount: count }).outline;
    const angles = this.buildTopicAngles(cleanTopic, category);
    const keywords = this.extractTopicKeywords(cleanTopic);

    const middleLayouts = ['image-right', 'two-column', 'content', 'quote'];
    const slides = [];

    for (let i = 0; i < count; i++) {
      const isFirst = i === 0;
      const isLast = i === count - 1;
      const num = String(i + 1).padStart(2, '0');
      const rawLabel = (outlineList[i] || `${cleanTopic} Topic ${i + 1}`)
        .replace(/^Slide\s*\d+\s*:\s*/i, '')
        .trim();
      const angle = angles[Math.max(0, (i - 1) % angles.length)];
      const layout = isFirst ? 'title' : isLast ? 'conclusion' : middleLayouts[(i - 1) % middleLayouts.length];

      slides.push({
        slideNumber: i + 1,
        layout,
        tag: `${num} • ${String(keywords[i % keywords.length] || category || cleanTopic).toUpperCase()}`,
        title: isFirst ? cleanTopic : rawLabel.slice(0, 74),
        subtitle: isFirst
          ? `${category} • ${tone} • ${language}`
          : isLast
            ? `Core takeaways and practical next steps for ${cleanTopic}`
            : `${cleanTopic} — ${angle.shortLabel}`,
        bullets: isFirst
          ? [cleanTopic, category, `${count} Slides`]
          : isLast
            ? [
                `${keywords[0] || cleanTopic}: Core concepts and principles mastered`,
                `Practical Application: Applying ${cleanTopic} to real workflows`,
                `Next Step: Evaluate priorities and start a focused pilot`
              ]
            : [angle.focusA, angle.focusB, angle.focusC],
        visualSuggestion: `${cleanTopic}: ${rawLabel}`,
        imageKeyword: `${keywords.slice(0, 3).join(' ')} ${angle.shortLabel}`.trim(),
        speakerNotes: `Slide ${i + 1} focuses on ${rawLabel} for ${cleanTopic}. Walk through each point clearly in ${language}.`
      });
    }

    return { deckTitle: cleanTopic, slides };
  },

  async generateOutline({ topic, category, language, slideCount, tone }) {
    const fallback = this.buildFallbackOutline({
      topic,
      category: category === 'Auto' ? 'Presentation' : category,
      slideCount: String(slideCount).toLowerCase() === 'auto' ? 10 : slideCount
    });
    try {
      const data = await this.callApi('/api/generate-deck', {
        topic, category, language, slideCount, tone, outlineOnly: true
      }, 40000);
      if (data && Array.isArray(data.outline) && data.outline.length > 0) {
        return { title: data.deckTitle || fallback.title, outline: data.outline, source: 'gemini' };
      }
    } catch (err) {
      fallback.warning = err.message;
    }
    return fallback;
  },

  async generatePresentation({
    topic,
    category,
    language,
    slideCount,
    tone,
    themeId = DEFAULT_PROFESSIONAL_TEMPLATE_ID,
    outline = null
  }) {
    const isAuto = String(slideCount).toLowerCase() === 'auto';
    const fallback = this.buildFallbackPresentation({
      topic,
      category: category === 'Auto' ? 'Presentation' : category,
      language: language === 'Auto' ? 'English' : language,
      slideCount: isAuto ? 10 : slideCount,
      tone,
      outline
    });

    let deck = fallback;
    let warning = '';
    let resolvedTheme = themeId && themeId !== 'auto' ? themeId : null;
    try {
      const serverData = (!isAuto && Number(slideCount) > 14)
        ? await this.generateInBatches({ topic, category, language, slideCount: Number(slideCount), tone, themeId: resolvedTheme || 'auto', outline })
        : await this.callApi('/api/generate-deck', { topic, category, language, slideCount, tone, themeId, outline });
      if (serverData && Array.isArray(serverData.slides) && serverData.slides.length > 0) {
        deck = { deckTitle: serverData.deckTitle || topic, slides: serverData.slides };
        if (!resolvedTheme && serverData.themeId) resolvedTheme = serverData.themeId;
      }
    } catch (err) {
      warning = err.message || 'AI unavailable';
    }
    this.lastWarning = warning;
    themeId = resolvedTheme || this.pickLocalTheme(topic);

    const total = deck.slides.length;
    const middleLayouts = ['image-right', 'two-column', 'content', 'quote'];
    const normalizedSlides = [];

    for (let idx = 0; idx < total; idx++) {
      const s = deck.slides[idx] || {};
      const isFirst = idx === 0;
      const isLast = idx === total - 1;
      const num = String(idx + 1).padStart(2, '0');

      let layout = s.layout;
      if (isFirst) layout = 'title';
      else if (isLast) layout = 'conclusion';
      else if (!['content', 'two-column', 'image-right', 'quote'].includes(layout)) {
        layout = middleLayouts[(idx - 1) % middleLayouts.length];
      }


      normalizedSlides.push({
        id: `slide-${Date.now()}-${idx + 1}`,
        slideNumber: idx + 1,
        layout,
        tag: `${num} • ${(s.tag || category).replace(/^\d+\s*[•-]\s*/g, '').toUpperCase()}`,
        title: s.title || `Slide ${idx + 1}`,
        subtitle: s.subtitle || '',
        bullets: Array.isArray(s.bullets) && s.bullets.length ? s.bullets.slice(0, 5) : [`${topic}: Key detail`],
        visualSuggestion: s.visualSuggestion || `${topic}: ${s.title || `Slide ${idx + 1}`}`,
        imageKeyword: s.imageKeyword || topic,
        imageUrl: '',
        imageQuery: s.imageQuery || s.imageKeyword || '',
        imageCredit: '',
        speakerNotes: s.speakerNotes || '',
        customBg: null,
        customAccent: null
      });
    }

    this.photosDisabled = false;
    await this.attachImages(normalizedSlides, { deckTitle: deck.deckTitle || topic, themeId });

    return {
      deckTitle: deck.deckTitle || topic,
      themeId,
      slides: normalizedSlides
    };
  },

  // Big decks: plan the outline first, then write slides in parallel batches so each
  // request finishes well inside the server time limit.
  async generateInBatches({ topic, category, language, slideCount, tone, themeId, outline }) {
    let plan = Array.isArray(outline) && outline.length ? { outline, deckTitle: topic, themeId } : null;
    if (!plan) {
      plan = await this.callApi('/api/generate-deck', { topic, category, language, slideCount, tone, themeId, outlineOnly: true }, 50000);
    }
    const items = plan.outline;
    const useTheme = themeId && themeId !== 'auto' ? themeId : (plan.themeId || DEFAULT_PROFESSIONAL_TEMPLATE_ID);
    const BATCH = 8;
    const jobs = [];
    for (let start = 0; start < items.length; start += BATCH) jobs.push(start);

    const results = new Array(jobs.length);
    let next = 0;
    const runJob = async (j) => {
      const start = jobs[j];
      const payload = {
        topic, category, language, tone, themeId: useTheme,
        outline: items.slice(start, start + BATCH), batchStart: start, batchTotal: items.length
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        try { results[j] = (await this.callApi('/api/generate-deck', payload, 58000)).slides; return; }
        catch (err) { if (attempt === 1) throw err; }
      }
    };
    const workers = Array.from({ length: Math.min(3, jobs.length) }, async () => {
      while (next < jobs.length) await runJob(next++);
    });
    await Promise.all(workers);

    return { deckTitle: plan.deckTitle || topic, themeId: useTheme, slides: results.flat() };
  },

  // ---- Real topic photos (served by /api/image: Pexels or Wikimedia Commons) ----
  photosDisabled: false,

  async fetchTopicPhoto(queries) {
    const qs = [...new Set((queries || []).map((q) => String(q || '').trim()).filter(Boolean))].slice(0, 3);
    if (!qs.length || this.photosDisabled) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    try {
      const params = new URLSearchParams();
      qs.forEach((q) => params.append('q', q));
      const res = await fetch(`/api/image?${params}`, { signal: controller.signal });
      if (res.status === 404 && !(await res.clone().json().catch(() => null))?.error) this.photosDisabled = true; // no API (static hosting)
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.dataUrl) return null;

      // Crop to 16:9 so the image fits the slide exactly in the editor, PPTX and PDF.
      const img = await new Promise((ok, bad) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = bad;
        im.src = data.dataUrl;
      });
      const W = 1280, H = 720;
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      const scale = Math.max(W / img.width, H / img.height);
      const dw = img.width * scale, dh = img.height * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      return { dataUrl: canvas.toDataURL('image/jpeg', 0.88), credit: data.credit || '' };
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  },

  // Real photo first; falls back to the locally drawn topic diagram.
  async ensureSlideImage(slide, index, { deckTitle, themeId }) {
    const photo = await this.fetchTopicPhoto([slide.imageQuery, slide.imageKeyword, slide.title, deckTitle]);
    if (photo) {
      slide.imageUrl = photo.dataUrl;
      slide.imageCredit = photo.credit;
      return 'photo';
    }
    slide.imageCredit = '';
    slide.imageUrl = await this.generateTopicVisualDataUrl({
      topic: deckTitle,
      slideTitle: slide.title,
      visualSuggestion: slide.visualSuggestion,
      imageKeyword: slide.imageKeyword,
      slideIndex: index,
      themeId
    });
    return 'diagram';
  },

  async attachImages(slides, ctx) {
    const targets = slides.map((s, i) => ({ s, i })).filter(({ s }) => s.layout === 'image-right' && !s.imageUrl);
    let cursor = 0;
    const worker = async () => {
      while (cursor < targets.length) {
        const { s, i } = targets[cursor++];
        await this.ensureSlideImage(s, i, ctx);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, targets.length) }, worker));
  },

  // Offline theme choice by keyword; used only when the AI did not pick one.
  pickLocalTheme(topic) {
    const t = String(topic || '').toLowerCase();
    const rules = [
      [/\b(ai|machine learning|neural|data science|llm)\b/, 'modern-violet'],
      [/\b(cyber|security|hack|network|blockchain)\b/, 'dark-cyber'],
      [/\b(health|medic|bio|pharma|hospital|disease)\b/, 'modern-teal'],
      [/\b(environment|climate|sustain|agricultur|farm|green|energy)\b/, 'corporate-forest'],
      [/\b(space|astronom|physics|universe)\b/, 'dark-nebula'],
      [/\b(finance|bank|invest|market|economy|business|strategy)\b/, 'corporate-navy'],
      [/\b(history|literature|culture|art|philosophy)\b/, 'academic-oxford'],
      [/\b(school|education|science|research|study)\b/, 'academic-cobalt']
    ];
    const hit = rules.find(([re]) => re.test(t));
    return hit ? hit[1] : DEFAULT_PROFESSIONAL_TEMPLATE_ID;
  },

  async transformSlideText(slide, mode, language = 'English') {
    const bullets = Array.isArray(slide.bullets) ? [...slide.bullets] : [];
    const instructions = {
      rewrite: 'Rewrite the slide text to be clearer, more engaging and more specific. Keep the same meaning and the same number of bullets.',
      summarize: 'Condense the slide text. Keep at most 3 bullets, each under 80 characters, keeping the "Label: detail" style.',
      grammar: 'Fix grammar, spelling and punctuation only. Do not change meaning, wording style or bullet count.'
    };

    try {
      const data = await this.callApi('/api/generate', {
        systemInstruction: `You edit presentation slide text. ${instructions[mode] || instructions.rewrite} Keep the text in ${language}. Return ONLY JSON: {"title": string, "subtitle": string, "bullets": string[]}.`,
        prompt: JSON.stringify({ title: slide.title, subtitle: slide.subtitle, bullets })
      }, 30000);
      const out = data && data.data;
      if (out && typeof out.title === 'string' && Array.isArray(out.bullets) && out.bullets.length) {
        return {
          title: out.title,
          subtitle: typeof out.subtitle === 'string' ? out.subtitle : slide.subtitle,
          bullets: out.bullets.map(String)
        };
      }
    } catch (err) {
      // Offline / no key: fall through to the simple local transform, but tell the caller.
      const local = this.localTransform(slide, mode);
      local.warning = err.message;
      return local;
    }
    return this.localTransform(slide, mode);
  },

  localTransform(slide, mode) {
    const clean = (t) => String(t || '')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:!?])/g, '$1')
      .trim()
      .replace(/^([a-z])/, (c) => c.toUpperCase());
    const bullets = (Array.isArray(slide.bullets) ? slide.bullets : []).map(clean);
    return {
      title: clean(slide.title),
      subtitle: clean(slide.subtitle),
      bullets: mode === 'summarize' ? bullets.slice(0, 3).map((b) => b.slice(0, 80)) : bullets
    };
  },

  async exportToPptx(state) {
    if (typeof PptxGenJS !== 'function') {
      throw new Error('PptxGenJS library is not loaded.');
    }

    const pptx = new PptxGenJS();
    // LAYOUT_WIDE is 13.333" x 7.5", which is what all coordinates below assume
    // (LAYOUT_16x9 is only 10" x 5.625" and pushed content off the slide).
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = 'SlideForge AI';
    pptx.title = state.deckTitle || 'Presentation';

    const theme = typeof getThemeById === 'function' ? getThemeById(state.themeId) : {};
    const cleanHex = (hex, fallbackHex) => String(hex || fallbackHex || '#0f172a').replace('#', '');
    const fontFace = state.fontFamily || theme.font || 'Inter';

    for (let i = 0; i < state.slides.length; i++) {
      const s = state.slides[i];
      const slide = pptx.addSlide();

      const bgHex = cleanHex(s.customBg || theme.bg, '#0f172a');
      const cardHex = cleanHex(theme.bg2, '#1e293b');
      const textHex = cleanHex(theme.text, '#f8fafc');
      const accentHex = cleanHex(s.customAccent || theme.accent, '#38bdf8');

      slide.background = { color: bgHex };
      if (s.speakerNotes) slide.addNotes(s.speakerNotes);

      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.333,
        h: 0.1,
        fill: { color: accentHex }
      });

      const bullets = Array.isArray(s.bullets) ? s.bullets : [];
      // One paragraph per bullet; a bold accent label before ":" when present.
      const runsFor = (items) => items.flatMap((item) => {
        const str = String(item || '');
        const idx = str.indexOf(':');
        const gap = { paraSpaceAfter: 8 };
        if (idx > 0 && idx < 36) {
          return [
            { text: str.slice(0, idx + 1), options: { bold: true, color: accentHex, bullet: { code: '25CF' }, ...gap } },
            { text: str.slice(idx + 1), options: { bold: false, color: textHex, breakLine: true } }
          ];
        }
        return [{ text: str, options: { color: textHex, bullet: { code: '25CF' }, breakLine: true, ...gap } }];
      });
      const bulletRuns = runsFor(bullets);

      if (s.layout === 'title' || s.layout === 'conclusion') {
        slide.addText(String(s.tag || '').toUpperCase(), {
          x: 1.0,
          y: 1.25,
          w: 11.333,
          h: 0.45,
          fontSize: 14,
          bold: true,
          color: accentHex,
          align: 'center',
          fontFace
        });

        slide.addText(String(s.title || ''), {
          x: 1.0,
          y: 1.85,
          w: 11.333,
          h: 1.7,
          fontSize: 38,
          bold: true,
          color: textHex,
          align: 'center',
          valign: 'middle',
          fontFace
        });

        slide.addShape(pptx.ShapeType.rect, {
          x: 6.16,
          y: 3.72,
          w: 1.0,
          h: 0.06,
          fill: { color: accentHex }
        });

        if (s.subtitle) {
          slide.addText(String(s.subtitle), {
            x: 1.5,
            y: 3.95,
            w: 10.333,
            h: 0.9,
            fontSize: 19,
            color: textHex,
            align: 'center',
            valign: 'middle',
            fontFace
          });
        }

        if (bullets.length) {
          slide.addText(bullets.join('   •   '), {
            x: 1.2,
            y: 5.1,
            w: 10.933,
            h: 0.7,
            fontSize: 15,
            bold: true,
            color: accentHex,
            align: 'center',
            valign: 'middle',
            fontFace
          });
        }
      } else if (s.layout === 'two-column') {
        this.addSlideHeader(pptx, slide, s, textHex, accentHex, fontFace, 11.933);
        const mid = Math.ceil(bullets.length / 2);

        slide.addShape(pptx.ShapeType.rect, {
          x: 0.7,
          y: 2.05,
          w: 5.8,
          h: 4.5,
          fill: { color: cardHex },
          line: { color: accentHex, width: 1.2 }
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: 6.833,
          y: 2.05,
          w: 5.8,
          h: 4.5,
          fill: { color: cardHex },
          line: { color: accentHex, width: 1.2 }
        });

        slide.addText(runsFor(bullets.slice(0, mid)), {
          x: 0.95,
          y: 2.25,
          w: 5.3,
          h: 4.1,
          fontSize: 16,
          valign: 'top',
          fontFace
        });
        slide.addText(runsFor(bullets.slice(mid)), {
          x: 7.083,
          y: 2.25,
          w: 5.3,
          h: 4.1,
          fontSize: 16,
          valign: 'top',
          fontFace
        });
      } else if (s.layout === 'image-right') {
        this.addSlideHeader(pptx, slide, s, textHex, accentHex, fontFace, 7.3);

        slide.addText(bulletRuns, {
          x: 0.7,
          y: 2.1,
          w: 7.2,
          h: 4.45,
          fontSize: 16.5,
          valign: 'top',
          fontFace
        });

        const imgDataUrl = s.imageUrl || await this.generateTopicVisualDataUrl({
          topic: state.deckTitle,
          slideTitle: s.title,
          visualSuggestion: s.visualSuggestion,
          imageKeyword: s.imageKeyword,
          slideIndex: i,
          themeId: state.themeId
        });

        if (imgDataUrl && imgDataUrl.startsWith('data:image/')) {
          slide.addImage({
            data: imgDataUrl,
            x: 8.15,
            y: 2.05,
            w: 4.48,
            h: 2.52
          });
          if (s.imageCredit) {
            slide.addText(String(s.imageCredit), {
              x: 8.15, y: 4.6, w: 4.48, h: 0.3, fontSize: 8, italic: true, color: textHex, transparency: 45, fontFace
            });
          }
        }
      } else if (s.layout === 'quote') {
        const quoteBy = s.subtitle || bullets[0] || '';
        slide.addShape(pptx.ShapeType.rect, {
          x: 1.0,
          y: 1.9,
          w: 0.12,
          h: 3.3,
          fill: { color: accentHex }
        });
        slide.addText(`"${String(s.title || '')}"`, {
          x: 1.4,
          y: 1.9,
          w: 10.9,
          h: 2.3,
          fontSize: 28,
          italic: true,
          bold: true,
          color: textHex,
          valign: 'middle',
          fontFace
        });
        slide.addText(`— ${String(quoteBy)}`, {
          x: 1.4,
          y: 4.45,
          w: 10.9,
          h: 0.65,
          fontSize: 18,
          color: accentHex,
          fontFace
        });
      } else {
        this.addSlideHeader(pptx, slide, s, textHex, accentHex, fontFace, 11.933);
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.7,
          y: 2.05,
          w: 11.933,
          h: 4.5,
          fill: { color: cardHex },
          line: { color: accentHex, width: 1.2 }
        });
        slide.addText(bulletRuns, {
          x: 1.0,
          y: 2.25,
          w: 11.333,
          h: 4.1,
          fontSize: 17,
          valign: 'top',
          fontFace
        });
      }

      slide.addText(`${String(state.deckTitle || 'Presentation')}  |  Slide ${i + 1} of ${state.slides.length}`, {
        x: 0.7,
        y: 6.95,
        w: 11.933,
        h: 0.35,
        fontSize: 11,
        color: textHex,
        align: 'right',
        fontFace
      });
    }

    const safeFileName = `${String(state.deckTitle || 'presentation').replace(/[^a-z0-9]/gi, '_')}.pptx`;
    await pptx.writeFile({ fileName: safeFileName });
  },

  addSlideHeader(pptx, slide, s, textHex, accentHex, fontFace, width = 11.933) {
    slide.addText(String(s.tag || '').toUpperCase(), {
      x: 0.7,
      y: 0.38,
      w: width,
      h: 0.32,
      fontSize: 11.5,
      bold: true,
      color: accentHex,
      fontFace
    });
    slide.addText(String(s.title || ''), {
      x: 0.7,
      y: 0.72,
      w: width,
      h: 0.72,
      fontSize: 25,
      bold: true,
      color: textHex,
      fontFace
    });
    if (s.subtitle) {
      slide.addText(String(s.subtitle), {
        x: 0.7,
        y: 1.44,
        w: width,
        h: 0.38,
        fontSize: 13.5,
        italic: true,
        color: textHex,
        fontFace
      });
    }
  }
};
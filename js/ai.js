const DEFAULT_GEMINI_KEY = 'AQ.Ab8RN6JxPfEtrOsfGqn9JUzXhYUhe9YT1BREQCZiccY-B-jOww';
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite'];
const INTERACTIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const DEFAULT_PROFESSIONAL_TEMPLATE_ID = 'corporate-navy';

const AIService = {
  initKey() {
    localStorage.setItem('GEMINI_LOCAL_API_KEY', DEFAULT_GEMINI_KEY);
  },

  getActiveKey() {
    const saved = localStorage.getItem('GEMINI_LOCAL_API_KEY');
    return (saved && saved.trim()) ? saved.trim() : DEFAULT_GEMINI_KEY;
  },

  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  },

  /**
   * Generates a crisp, topic-matched high-resolution PNG Data URL via HTML5 Canvas
   * so images load instantaneously, never fail CORS, match theme colors, and export cleanly to .PPTX & .PDF.
   */
  generateTopicVisualDataUrl({ topic, slideTitle, visualSuggestion, imageKeyword, slideIndex = 1, themeId = DEFAULT_PROFESSIONAL_TEMPLATE_ID }) {
    const theme = (typeof getThemeById === 'function')
      ? getThemeById(themeId)
      : { bg: '#0f172a', bg2: '#1e293b', text: '#f8fafc', accent: '#38bdf8' };

    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 520;
    const ctx = canvas.getContext('2d');

    const seed = this.hashString(`${topic}-${slideTitle}-${slideIndex}`);
    const variant = seed % 4;

    // Background gradient matching active theme
    const grad = ctx.createLinearGradient(0, 0, 800, 520);
    grad.addColorStop(0, theme.bg2 || '#1e293b');
    grad.addColorStop(1, theme.bg || '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 520);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 40; x < 800; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 520);
      ctx.stroke();
    }
    for (let y = 40; y < 520; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(800, y);
      ctx.stroke();
    }

    // Accent glow circle
    const glow = ctx.createRadialGradient(620, 120, 20, 620, 120, 280);
    glow.addColorStop(0, `${theme.accent}44`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 800, 520);

    // Outer glass card frame
    this.roundRect(ctx, 36, 36, 728, 448, 22, 'rgba(255,255,255,0.05)', `${theme.accent}66`, 2);

    // Top badge pill
    const badgeText = (imageKeyword || topic || 'KEY CONCEPT').toUpperCase().slice(0, 34);
    this.roundRect(ctx, 64, 62, 340, 34, 17, `${theme.accent}26`, theme.accent, 1.5);
    ctx.fillStyle = theme.accent;
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText(`●  ${badgeText}`, 82, 84);

    // Draw topic-driven infographic diagram in center
    if (variant === 0) {
      // Growth Bar + Trend Curve Visual
      const bars = [120, 175, 150, 225, 275];
      const labels = ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Target'];
      bars.forEach((h, i) => {
        const bx = 95 + i * 125;
        const by = 370 - h;
        this.roundRect(ctx, bx, by, 72, h, 10, i === 4 ? theme.accent : `${theme.accent}55`, theme.accent, 1.5);
        ctx.fillStyle = theme.text;
        ctx.font = '600 13px Inter, sans-serif';
        ctx.fillText(labels[i], bx + 8, 395);
      });
    } else if (variant === 1) {
      // Connected Nodes / Architecture Hub
      const nodes = [
        { x: 400, y: 235, r: 52, label: 'CORE' },
        { x: 185, y: 165, r: 36, label: '01' },
        { x: 615, y: 165, r: 36, label: '02' },
        { x: 185, y: 315, r: 36, label: '03' },
        { x: 615, y: 315, r: 36, label: '04' }
      ];
      ctx.strokeStyle = `${theme.accent}88`;
      ctx.lineWidth = 3;
      for (let i = 1; i < nodes.length; i++) {
        ctx.beginPath();
        ctx.moveTo(nodes[0].x, nodes[0].y);
        ctx.lineTo(nodes[i].x, nodes[i].y);
        ctx.stroke();
      }
      nodes.forEach((n, idx) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? theme.accent : theme.bg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = theme.accent;
        ctx.stroke();

        ctx.fillStyle = idx === 0 ? '#090d16' : theme.text;
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y + 6);
      });
      ctx.textAlign = 'left';
    } else if (variant === 2) {
      // Concentric Radar / Impact Rings
      [135, 95, 55].forEach((radius, idx) => {
        ctx.beginPath();
        ctx.arc(400, 240, radius, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? `${theme.accent}44` : 'rgba(255,255,255,0.03)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = idx === 2 ? theme.accent : `${theme.accent}66`;
        ctx.stroke();
      });
      ctx.fillStyle = theme.text;
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SLIDE 0${slideIndex + 1}`, 400, 246);
      ctx.textAlign = 'left';
    } else {
      // 3-Step Horizontal Process Cards
      for (let i = 0; i < 3; i++) {
        const cx = 75 + i * 225;
        this.roundRect(ctx, cx, 145, 195, 200, 16, 'rgba(255,255,255,0.06)', `${theme.accent}88`, 2);
        ctx.fillStyle = theme.accent;
        ctx.font = 'bold 26px Inter, sans-serif';
        ctx.fillText(`0${i + 1}`, cx + 22, 192);
        ctx.fillStyle = theme.text;
        ctx.font = '600 15px Inter, sans-serif';
        ctx.fillText(`Stage ${i + 1}`, cx + 22, 228);
        ctx.fillStyle = `${theme.accent}99`;
        ctx.fillRect(cx + 22, 248, 120, 6);
        ctx.fillRect(cx + 22, 266, 90, 6);
      }
    }

    // Bottom Topic Caption Bar
    this.roundRect(ctx, 64, 412, 672, 48, 12, 'rgba(0,0,0,0.35)', `${theme.accent}44`, 1);
    ctx.fillStyle = theme.text;
    ctx.font = '600 15px Inter, sans-serif';
    const caption = (visualSuggestion || slideTitle || topic).slice(0, 68);
    ctx.fillText(caption, 84, 441);

    return canvas.toDataURL('image/png');
  },

  roundRect(ctx, x, y, width, height, radius, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  },

  extractInteractionText(data) {
    if (typeof data?.output_text === 'string' && data.output_text.trim()) {
      return data.output_text;
    }

    const items = Array.isArray(data?.steps)
      ? data.steps
      : Array.isArray(data?.outputs)
        ? data.outputs
        : [];

    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (typeof item?.text === 'string' && item.text.trim()) {
        return item.text;
      }
      if (Array.isArray(item?.content)) {
        const textPart = item.content.find(c => typeof c?.text === 'string' && c.text.trim());
        if (textPart) return textPart.text;
      }
    }

    return '{}';
  },

  buildInteractionPayload(prompt, systemInstruction, modelName = GEMINI_MODEL) {
    return {
      model: modelName,
      system_instruction: systemInstruction || 'You are an expert presentation designer.',
      input: prompt || '',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json'
      }
    };
  },

  async requestInteractionDirect(apiKey, basePayload) {
    let lastError = new Error('Interactions API request failed.');

    for (const modelName of GEMINI_FALLBACK_MODELS) {
      const payload = { ...basePayload, model: modelName };

      for (let retry = 0; retry <= 2; retry++) {
        let res = await fetch(INTERACTIONS_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify(payload)
        });

        let data = await res.json().catch(() => ({}));

        if (
          !res.ok &&
          apiKey.startsWith('AQ.') &&
          (res.status === 400 || res.status === 401 || res.status === 403)
        ) {
          const bearerRes = await fetch(INTERACTIONS_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(payload)
          });
          res = bearerRes;
          data = await bearerRes.json().catch(() => ({}));
        }

        if (res.ok) {
          return data;
        }

        const errMsg = data?.error?.message || `Interactions API Error (HTTP ${res.status})`;
        lastError = new Error(errMsg);

        const isTransient =
          res.status === 429 ||
          res.status === 500 ||
          res.status === 502 ||
          res.status === 503 ||
          res.status === 504 ||
          /high demand|overloaded|unavailable/i.test(errMsg);

        if (!isTransient) {
          throw lastError;
        }

        if (retry < 2) {
          await new Promise(resolve => setTimeout(resolve, 1200 * (retry + 1)));
        }
      }
    }

    throw lastError;
  },

  async callGemini(prompt, systemInstruction) {
    const clientApiKey = this.getActiveKey();
    const payload = this.buildInteractionPayload(prompt, systemInstruction, GEMINI_MODEL);

    const isLocalFileOrLiveServer =
      window.location.protocol === 'file:' ||
      window.location.port === '5500' ||
      window.location.port === '5501';

    if (!isLocalFileOrLiveServer) {
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, systemInstruction, clientApiKey })
        });

        const serverData = await res.json().catch(() => ({}));
        if (res.ok && serverData.result) {
          return this.parseJsonSafely(serverData.result);
        }
        if (serverData.error && res.status !== 404 && res.status !== 405) {
          throw new Error(serverData.error);
        }
      } catch (err) {
        if (err.message && !err.message.includes('Failed to fetch') && !err.message.includes('404')) {
          throw err;
        }
      }
    }

    const directData = await this.requestInteractionDirect(clientApiKey, payload);
    const rawText = this.extractInteractionText(directData);
    return this.parseJsonSafely(rawText);
  },

  async checkApiConnection() {
    const clientApiKey = this.getActiveKey();
    const prompt = 'Return {"status":"ok"}';
    const systemInstruction = 'Reply with JSON only.';
    const payload = this.buildInteractionPayload(prompt, systemInstruction, GEMINI_MODEL);

    const isLocalFileOrLiveServer =
      window.location.protocol === 'file:' ||
      window.location.port === '5500' ||
      window.location.port === '5501';

    if (!isLocalFileOrLiveServer) {
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, systemInstruction, clientApiKey })
        });
        const serverData = await res.json().catch(() => ({}));
        if (res.ok && serverData.result) {
          this.parseJsonSafely(serverData.result);
          return { ok: true };
        }
        if (serverData.error && res.status !== 404 && res.status !== 405) {
          return { ok: false, message: serverData.error };
        }
      } catch (err) {
        if (err.message && !err.message.includes('Failed to fetch') && !err.message.includes('404')) {
          return { ok: false, message: err.message };
        }
      }
    }

    try {
      const directData = await this.requestInteractionDirect(clientApiKey, payload);
      const rawText = this.extractInteractionText(directData);
      this.parseJsonSafely(rawText);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err?.message || 'Unable to connect to Gemini Interactions API.' };
    }
  },

  parseJsonSafely(text) {
    const cleaned = String(text || '{}')
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const jsonSlice = firstBrace !== -1 && lastBrace !== -1
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

    return JSON.parse(jsonSlice);
  },

  async generateOutline({ topic, category, language, slideCount, tone }) {
    const sys = `You are a senior presentation architect. Return ONLY valid JSON: {"title": "Deck Title", "outline": ["Slide 1: Title & Overview", "Slide 2: ...", "..."]}. Order slides logically from first to last. Write strictly in ${language}.`;
    const prompt = `Create a sequential ${slideCount}-slide outline from first to last for a ${category} presentation on "${topic}" with a ${tone} tone.`;
    return await this.callGemini(prompt, sys);
  },

  async generatePresentation({ topic, category, language, slideCount, tone, themeId = DEFAULT_PROFESSIONAL_TEMPLATE_ID, outline = null }) {
    const sys = `You are a McKinsey-grade presentation strategist and PowerPoint designer.
Generate a complete, logically ordered ${slideCount}-slide presentation (Slide 1 to Slide ${slideCount}) strictly in ${language}.
Return ONLY valid JSON matching this exact schema:
{
  "deckTitle": "Compelling Executive Deck Title",
  "slides": [
    {
      "slideNumber": 1,
      "layout": "title | content | two-column | image-right | quote | conclusion",
      "tag": "SECTION LABEL",
      "title": "Action-Oriented Headline (max 9 words)",
      "subtitle": "Crisp supporting takeaway sentence",
      "bullets": [
        "Bold Key Phrase: Specific data-backed insight or actionable point",
        "Bold Key Phrase: Concrete mechanism, example, or outcome",
        "Bold Key Phrase: Strategic impact or implementation step",
        "Bold Key Phrase: Measurable metric or best practice"
      ],
      "visualSuggestion": "Specific diagram or chart title for this exact slide",
      "imageKeyword": "3-word topic visual label",
      "speakerNotes": "Natural 3-sentence presenter script in ${language}"
    }
  ]
}
Strict Quality & First-to-Last Flow Rules:
1. Slide 1 MUST use layout "title" with an executive title, strong subtitle, and 2-3 scope tags in bullets.
2. Slide 2 MUST introduce the problem statement, context, or agenda.
3. Middle slides MUST progress logically (Foundations -> Core Architecture/Process -> Key Applications/Data -> Comparison/Advantages -> Challenges & Solutions) and alternate cleanly between "image-right", "two-column", "content", and "quote".
4. Final slide (${slideCount}) MUST use layout "conclusion" with key takeaways and next steps.
5. Keep every bullet crisp, informative, and non-generic—tailored deeply to "${topic}".`;

    const outlinePrompt = outline ? `Follow this exact first-to-last slide sequence: ${JSON.stringify(outline)}.` : '';
    const prompt = `Topic: "${topic}"
Category: ${category}
Language: ${language}
Tone: ${tone}
Slide Count: ${slideCount}
${outlinePrompt}`;

    const data = await this.callGemini(prompt, sys);
    if (!data || !Array.isArray(data.slides) || data.slides.length === 0) {
      throw new Error('AI returned an invalid or empty slide list. Please try again.');
    }

    const total = data.slides.length;
    const layoutPattern = ['image-right', 'two-column', 'image-right', 'content', 'quote'];

    data.slides = data.slides.map((s, idx) => {
      const isFirst = idx === 0;
      const isLast = idx === total - 1;
      const paddedNum = String(idx + 1).padStart(2, '0');

      let resolvedLayout = s.layout;
      if (isFirst) {
        resolvedLayout = 'title';
      } else if (isLast) {
        resolvedLayout = 'conclusion';
      } else if (!['content', 'two-column', 'image-right', 'quote'].includes(resolvedLayout)) {
        resolvedLayout = layoutPattern[(idx - 1) % layoutPattern.length];
      }

      const showVisual = !isFirst && !isLast && resolvedLayout === 'image-right';
      const generatedVisual = showVisual
        ? this.generateTopicVisualDataUrl({
            topic,
            slideTitle: s.title || `Slide ${idx + 1}`,
            visualSuggestion: s.visualSuggestion || s.title,
            imageKeyword: s.imageKeyword || topic,
            slideIndex: idx,
            themeId
          })
        : '';

      return {
        id: `slide-${Date.now()}-${idx + 1}`,
        slideNumber: idx + 1,
        layout: resolvedLayout,
        tag: `${paddedNum} • ${(s.tag || category).replace(/^\d+\s*[•-]\s*/g, '').toUpperCase()}`,
        title: s.title || `Slide ${idx + 1}`,
        subtitle: s.subtitle || '',
        bullets: Array.isArray(s.bullets) && s.bullets.length ? s.bullets : ['Key strategic takeaway'],
        visualSuggestion: s.visualSuggestion || `${topic} — ${s.title}`,
        imageKeyword: s.imageKeyword || `${topic} ${s.title}`,
        imageUrl: generatedVisual,
        speakerNotes: s.speakerNotes || '',
        customBg: null,
        customAccent: null
      };
    });

    return data;
  },

  async transformSlideText(slide, mode, language = 'English') {
    const instructions = {
      rewrite: 'Rewrite the slide title, subtitle, and bullet points to be sharper, more executive, and engaging.',
      summarize: 'Summarize the bullet points into 3 ultra-concise, high-impact takeaways (max 10 words each).',
      grammar: 'Correct all grammar, spelling, and punctuation errors while preserving original meaning.'
    };

    const sys = `You are a presentation editor. ${instructions[mode]} Keep the same language (${language}). Return ONLY valid JSON: {"title": "...", "subtitle": "...", "bullets": ["..."]}.`;
    const prompt = JSON.stringify({
      title: slide.title,
      subtitle: slide.subtitle,
      bullets: slide.bullets
    });

    return await this.callGemini(prompt, sys);
  }
};
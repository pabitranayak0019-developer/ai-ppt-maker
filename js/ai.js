const DEFAULT_GEMINI_KEY = 'AQ.Ab8RN6JTFgtlvbOEBe14qpbiyZqJZJdqXmvhI0xUlUkzD6HuTQ';
const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'];
const INTERACTIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const DEFAULT_PROFESSIONAL_TEMPLATE_ID = 'corporate-navy';

const AIService = {
  initKey() {
    localStorage.setItem('GEMINI_LOCAL_API_KEY', DEFAULT_GEMINI_KEY);
  },

  getActiveKey() {
    const saved = localStorage.getItem('GEMINI_LOCAL_API_KEY');
    return saved && saved.trim() ? saved.trim() : DEFAULT_GEMINI_KEY;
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

  generateTopicVisualDataUrl({
    topic,
    slideTitle,
    visualSuggestion,
    imageKeyword,
    slideIndex = 1,
    themeId = DEFAULT_PROFESSIONAL_TEMPLATE_ID
  }) {
    const theme =
      typeof getThemeById === 'function'
        ? getThemeById(themeId)
        : { bg: '#0f172a', bg2: '#1e293b', text: '#f8fafc', accent: '#38bdf8' };

    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const seed = this.hashString(`${topic}-${slideTitle}-${slideIndex}`);
    const variant = seed % 4;
    const accent = theme.accent || '#38bdf8';

    const grad = ctx.createLinearGradient(0, 0, 800, 520);
    grad.addColorStop(0, theme.bg2 || '#1e293b');
    grad.addColorStop(1, theme.bg || '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 520);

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

    const glow = ctx.createRadialGradient(620, 120, 20, 620, 120, 280);
    glow.addColorStop(0, `${accent}44`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 800, 520);

    this.roundRect(ctx, 36, 36, 728, 448, 22, 'rgba(255,255,255,0.05)', `${accent}66`, 2);

    const badgeText = (imageKeyword || topic || 'KEY CONCEPT').toUpperCase().slice(0, 34);
    this.roundRect(ctx, 64, 62, 360, 34, 17, `${accent}26`, accent, 1.5);
    ctx.fillStyle = accent;
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText(`●  ${badgeText}`, 82, 84);

    if (variant === 0) {
      const bars = [120, 175, 150, 225, 275];
      const labels = ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Target'];
      bars.forEach((h, i) => {
        const bx = 95 + i * 125;
        const by = 370 - h;
        this.roundRect(ctx, bx, by, 72, h, 10, i === 4 ? accent : `${accent}55`, accent, 1.5);
        ctx.fillStyle = theme.text;
        ctx.font = '600 13px Inter, sans-serif';
        ctx.fillText(labels[i], bx + 8, 395);
      });
    } else if (variant === 1) {
      const nodes = [
        { x: 400, y: 235, r: 52, label: 'CORE' },
        { x: 185, y: 165, r: 36, label: '01' },
        { x: 615, y: 165, r: 36, label: '02' },
        { x: 185, y: 315, r: 36, label: '03' },
        { x: 615, y: 315, r: 36, label: '04' }
      ];
      ctx.strokeStyle = `${accent}88`;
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
        ctx.fillStyle = idx === 0 ? accent : theme.bg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = accent;
        ctx.stroke();

        ctx.fillStyle = idx === 0 ? '#090d16' : theme.text;
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y + 6);
      });
      ctx.textAlign = 'left';
    } else if (variant === 2) {
      [135, 95, 55].forEach((radius, idx) => {
        ctx.beginPath();
        ctx.arc(400, 240, radius, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? `${accent}44` : 'rgba(255,255,255,0.03)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = idx === 2 ? accent : `${accent}66`;
        ctx.stroke();
      });
      ctx.fillStyle = theme.text;
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SLIDE 0${slideIndex + 1}`, 400, 246);
      ctx.textAlign = 'left';
    } else {
      for (let i = 0; i < 3; i++) {
        const cx = 75 + i * 225;
        this.roundRect(ctx, cx, 145, 195, 200, 16, 'rgba(255,255,255,0.06)', `${accent}88`, 2);
        ctx.fillStyle = accent;
        ctx.font = 'bold 26px Inter, sans-serif';
        ctx.fillText(`0${i + 1}`, cx + 22, 192);
        ctx.fillStyle = theme.text;
        ctx.font = '600 15px Inter, sans-serif';
        ctx.fillText(`Stage ${i + 1}`, cx + 22, 228);
        ctx.fillStyle = `${accent}99`;
        ctx.fillRect(cx + 22, 248, 120, 6);
        ctx.fillRect(cx + 22, 266, 90, 6);
      }
    }

    this.roundRect(ctx, 64, 412, 672, 48, 12, 'rgba(0,0,0,0.35)', `${accent}44`, 1);
    ctx.fillStyle = theme.text;
    ctx.font = '600 15px Inter, sans-serif';
    const caption = String(visualSuggestion || slideTitle || topic || '').slice(0, 68);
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

  extractResponseText(data) {
    if (typeof data?.output_text === 'string' && data.output_text.trim()) {
      return data.output_text.trim();
    }

    const items = Array.isArray(data?.steps)
      ? data.steps
      : Array.isArray(data?.outputs)
        ? data.outputs
        : [];

    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (typeof item?.text === 'string' && item.text.trim()) {
        return item.text.trim();
      }
      if (Array.isArray(item?.content)) {
        const part = item.content.find((c) => typeof c?.text === 'string' && c.text.trim());
        if (part) return part.text.trim();
      }
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      const combined = parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('').trim();
      if (combined) return combined;
    }

    return '{}';
  },

  async tryTokenEndpoints(token, prompt, systemInstruction) {
    const headerVariants = token.startsWith('AQ.')
      ? [
          { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          { 'Content-Type': 'application/json', 'x-goog-api-key': token }
        ]
      : [
          { 'Content-Type': 'application/json', 'x-goog-api-key': token },
          { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        ];

    for (const modelName of GEMINI_FALLBACK_MODELS) {
      const endpoints = [
        {
          url: INTERACTIONS_ENDPOINT,
          body: {
            model: modelName,
            system_instruction: systemInstruction || 'You are an expert presentation designer.',
            input: prompt || '',
            store: false,
            response_format: { type: 'text', mime_type: 'application/json' }
          }
        },
        {
          url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
          body: {
            systemInstruction: { parts: [{ text: systemInstruction || 'You are an expert presentation designer.' }] },
            contents: [{ role: 'user', parts: [{ text: prompt || '' }] }],
            generationConfig: { temperature: 0.7, responseMimeType: 'application/json' }
          }
        }
      ];

      for (const ep of endpoints) {
        for (const headers of headerVariants) {
          try {
            const res = await fetch(ep.url, {
              method: 'POST',
              headers,
              body: JSON.stringify(ep.body)
            });
            if (!res.ok) continue;
            const data = await res.json().catch(() => null);
            const rawText = this.extractResponseText(data);
            const parsed = this.parseJsonSafely(rawText);
            if (parsed && Object.keys(parsed).length > 0) {
              return parsed;
            }
          } catch (_) {
            // Continue to next endpoint/header variant
          }
        }
      }
    }

    return null;
  },

  buildFallbackOutline({ topic, category, slideCount }) {
    const count = Math.max(5, Math.min(50, parseInt(slideCount, 10) || 10));
    const stages = [
      `Slide 1: ${topic} — Overview & Objectives`,
      `Slide 2: Problem Statement & Current Landscape in ${category}`,
      `Slide 3: Core Concepts & Key Principles`,
      `Slide 4: Architecture, Workflow & Execution Model`,
      `Slide 5: Practical Use Cases & Real-World Applications`,
      `Slide 6: Comparative Advantages & Measurable Impact`,
      `Slide 7: Challenges, Risks & Mitigation Strategies`,
      `Slide 8: Implementation Roadmap & Milestones`,
      `Slide 9: Best Practices & Governance`,
      `Slide 10: Key Takeaways, Summary & Next Steps`
    ];
    const outline = [];
    for (let i = 0; i < count; i++) {
      if (i < stages.length - 1) {
        outline.push(stages[i]);
      } else if (i === count - 1) {
        outline.push(`Slide ${count}: Summary, Conclusion & Q&A`);
      } else {
        outline.push(`Slide ${i + 1}: ${topic} — Deep Dive Module ${i + 1}`);
      }
    }
    return { title: `${topic} — Presentation`, outline };
  },

  buildFallbackPresentation({ topic, category, language, slideCount, tone, outline }) {
    const count = Math.max(5, Math.min(50, parseInt(slideCount, 10) || 10));
    const outlineList = Array.isArray(outline) && outline.length
      ? outline
      : this.buildFallbackOutline({ topic, category, slideCount: count }).outline;

    const layoutPattern = ['image-right', 'two-column', 'image-right', 'content', 'quote'];
    const slides = [];

    for (let i = 0; i < count; i++) {
      const isFirst = i === 0;
      const isLast = i === count - 1;
      const paddedNum = String(i + 1).padStart(2, '0');
      const outlineLabel = (outlineList[i] || `Slide ${i + 1}: ${topic}`)
        .replace(/^Slide\s*\d+\s*:\s*/i, '')
        .trim();

      const layout = isFirst
        ? 'title'
        : isLast
          ? 'conclusion'
          : layoutPattern[(i - 1) % layoutPattern.length];

      slides.push({
        slideNumber: i + 1,
        layout,
        tag: `${paddedNum} • ${String(category || 'PRESENTATION').toUpperCase()}`,
        title: isFirst ? topic : outlineLabel.slice(0, 72),
        subtitle: isFirst
          ? `${category} Presentation • ${tone} • ${language}`
          : isLast
            ? `Key conclusions and actionable next steps for ${topic}`
            : `Focused perspective on ${topic} (${language})`,
        bullets: isFirst
          ? [category, language, `${count} Slides`]
          : [
              `Core Focus: Structured breakdown of ${outlineLabel}`,
              `Key Benefit: Clear execution path with measurable outcomes`,
              `Best Practice: Aligning strategy, tooling, and team readiness`,
              `Next Action: Validate priorities and track milestone progress`
            ],
        visualSuggestion: `${topic} — ${outlineLabel}`,
        imageKeyword: `${topic} ${category}`,
        speakerNotes: `Slide ${i + 1} covers ${outlineLabel} in the context of ${topic}. Emphasize practical execution and clarity for the audience.`
      });
    }

    return {
      deckTitle: topic,
      slides
    };
  },

  async callGemini(prompt, systemInstruction, fallbackBuilder = null) {
    const token = this.getActiveKey();

    if (token) {
      const isLocalFileOrLiveServer =
        window.location.protocol === 'file:' ||
        window.location.port === '5500' ||
        window.location.port === '5501';

      if (!isLocalFileOrLiveServer) {
        try {
          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, systemInstruction, clientApiKey: token })
          });
          if (res.ok) {
            const serverData = await res.json().catch(() => null);
            if (serverData?.result) {
              const parsed = this.parseJsonSafely(serverData.result);
              if (parsed && Object.keys(parsed).length > 0) {
                return parsed;
              }
            }
          }
        } catch (_) {
          // Continue to direct attempt / fallback
        }
      }

      const directParsed = await this.tryTokenEndpoints(token, prompt, systemInstruction);
      if (directParsed) {
        return directParsed;
      }
    }

    if (typeof fallbackBuilder === 'function') {
      return fallbackBuilder();
    }

    return {};
  },

  async checkApiConnection() {
    const token = this.getActiveKey();
    if (!token) {
      return { ok: false, message: 'No token configured; using built-in slide engine.' };
    }
    const parsed = await this.tryTokenEndpoints(token, 'Return {"status":"ok"}', 'Reply with JSON only.');
    if (parsed) {
      return { ok: true };
    }
    return {
      ok: false,
      message: 'AQ token rejected by Gemini REST API; built-in generator active so slides still run smoothly.'
    };
  },

  parseJsonSafely(text) {
    const cleaned = String(text || '{}')
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const jsonSlice =
      firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace
        ? cleaned.slice(firstBrace, lastBrace + 1)
        : cleaned;

    return JSON.parse(jsonSlice);
  },

  async generateOutline({ topic, category, language, slideCount, tone }) {
    const sys = `You are a senior presentation architect. Return ONLY valid JSON: {"title": "Deck Title", "outline": ["Slide 1: Title & Overview", "Slide 2: ...", "..."]}. Order slides logically from first to last. Write strictly in ${language}.`;
    const prompt = `Create a sequential ${slideCount}-slide outline from first to last for a ${category} presentation on "${topic}" with a ${tone} tone.`;
    return await this.callGemini(prompt, sys, () =>
      this.buildFallbackOutline({ topic, category, slideCount })
    );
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
    const sys = `You are a presentation strategist and designer.
Generate a complete, logically ordered ${slideCount}-slide presentation (Slide 1 to Slide ${slideCount}) strictly in ${language}.
Return ONLY valid JSON matching this exact schema:
{
  "deckTitle": "Compelling Deck Title",
  "slides": [
    {
      "slideNumber": 1,
      "layout": "title | content | two-column | image-right | quote | conclusion",
      "tag": "SECTION LABEL",
      "title": "Action-Oriented Headline (max 9 words)",
      "subtitle": "Crisp supporting takeaway sentence",
      "bullets": [
        "Key Phrase: Specific insight or actionable point",
        "Key Phrase: Concrete mechanism, example, or outcome",
        "Key Phrase: Strategic impact or implementation step",
        "Key Phrase: Measurable metric or best practice"
      ],
      "visualSuggestion": "Specific diagram or chart title for this exact slide",
      "imageKeyword": "3-word topic visual label",
      "speakerNotes": "Natural 3-sentence presenter script in ${language}"
    }
  ]
}
Rules:
1. Slide 1 MUST use layout "title".
2. Final slide (${slideCount}) MUST use layout "conclusion".
3. Middle slides should alternate cleanly between "image-right", "two-column", "content", and "quote".
4. Keep every bullet crisp and tailored to "${topic}".`;

    const outlinePrompt = outline ? `Follow this exact first-to-last slide sequence: ${JSON.stringify(outline)}.` : '';
    const prompt = `Topic: "${topic}"
Category: ${category}
Language: ${language}
Tone: ${tone}
Slide Count: ${slideCount}
${outlinePrompt}`;

    const data = await this.callGemini(prompt, sys, () =>
      this.buildFallbackPresentation({ topic, category, language, slideCount, tone, outline })
    );

    if (!data || !Array.isArray(data.slides) || data.slides.length === 0) {
      const fallbackData = this.buildFallbackPresentation({
        topic,
        category,
        language,
        slideCount,
        tone,
        outline
      });
      data.deckTitle = fallbackData.deckTitle;
      data.slides = fallbackData.slides;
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
      rewrite: 'Rewrite the slide title, subtitle, and bullet points to be sharper and engaging.',
      summarize: 'Summarize the bullet points into 3 concise takeaways (max 10 words each).',
      grammar: 'Correct all grammar, spelling, and punctuation errors while preserving original meaning.'
    };

    const sys = `You are a presentation editor. ${instructions[mode]} Keep the same language (${language}). Return ONLY valid JSON: {"title": "...", "subtitle": "...", "bullets": ["..."]}.`;
    const prompt = JSON.stringify({
      title: slide.title,
      subtitle: slide.subtitle,
      bullets: slide.bullets
    });

    return await this.callGemini(prompt, sys, () => {
      const bullets = Array.isArray(slide.bullets) ? [...slide.bullets] : [];
      if (mode === 'summarize') {
        return {
          title: slide.title,
          subtitle: slide.subtitle,
          bullets: bullets.slice(0, 3).map((b) => String(b).split(':').slice(0, 2).join(':').slice(0, 75))
        };
      }
      return {
        title: slide.title,
        subtitle: slide.subtitle,
        bullets
      };
    });
  }
};

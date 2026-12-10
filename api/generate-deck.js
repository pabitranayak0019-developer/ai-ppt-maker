import { setCors, readBody, generateJson } from './_lib/gemini.js';
import { THEME_IDS, THEME_LIST_TEXT } from './_lib/themes.js';

const LAYOUTS = ['content', 'two-column', 'image-right', 'quote'];
const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// Make whatever the model returned safe and consistent for the editor/exporter.
function normalizeSlides(rawSlides, wantCount, offset = 0, grandTotal = null) {
  let slides = rawSlides.filter((s) => s && typeof s === 'object');
  if (wantCount && slides.length > wantCount) slides = slides.slice(0, wantCount);
  const total = grandTotal || slides.length;
  return slides.map((s, li) => {
    const i = offset + li; // position in the whole deck
    const isFirst = i === 0;
    const isLast = i === total - 1 && total > 1;
    let layout = isFirst ? 'title' : isLast ? 'conclusion' : s.layout;
    if (!isFirst && !isLast && !LAYOUTS.includes(layout)) layout = LAYOUTS[(i - 1) % LAYOUTS.length];
    let bullets = (Array.isArray(s.bullets) ? s.bullets : []).map((b) => str(b, 160)).filter(Boolean).slice(0, 5);
    if (layout === 'two-column' && bullets.length < 4) layout = 'content';
    return {
      slideNumber: i + 1,
      layout,
      tag: str(s.tag, 40),
      title: str(s.title, 90) || `Slide ${i + 1}`,
      subtitle: str(s.subtitle, 140),
      bullets,
      visualSuggestion: str(s.visualSuggestion, 160),
      imageKeyword: str(s.imageKeyword, 60),
      imageQuery: str(s.imageQuery, 80),
      speakerNotes: str(s.speakerNotes, 700)
    };
  });
}

export default async function handler(req, res) {
  if (setCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    topic = '',
    category = 'Auto',
    language = 'Auto',
    slideCount = 'auto',
    tone = 'Professional & Executive',
    themeId = 'auto',
    outline = null,
    outlineOnly = false,
    batchStart = null,
    batchTotal = null
  } = readBody(req);
  const isBatch = Array.isArray(outline) && outline.length > 0 && Number.isInteger(batchStart) && Number.isInteger(batchTotal);

  const cleanTopic = String(topic || '').trim().slice(0, 1500) || 'Presentation Topic';
  const isAuto = String(slideCount).toLowerCase() === 'auto';
  const parsedCount = parseInt(slideCount, 10);
  const safeCount = isBatch ? outline.length : isAuto ? null : Math.max(5, Math.min(50, parsedCount || 10));
  const countRule = safeCount
    ? `exactly ${safeCount} slides`
    : 'between 9 and 13 slides — choose the number that covers the topic well without padding';
  const langRule = /^auto/i.test(String(language))
    ? 'Write in the same language as the topic text (if the topic is in English or romanized text, write in English).'
    : `Write everything strictly in ${String(language).slice(0, 40)}.`;
  const fixedTheme = THEME_IDS.includes(themeId);

  const systemInstruction = outlineOnly
    ? `You are a presentation planner. Return ONLY valid JSON: {"deckTitle": string, ${fixedTheme ? '' : '"themeId": string (best match from: ' + THEME_LIST_TEXT + '), '}"outline": string[]} with ${countRule}.
Each entry is a specific, topic-relevant slide headline in presentation order. Entry 1 is the title slide, the last is the conclusion. ${langRule}`
    : `You are a senior presentation designer and subject-matter researcher who builds board-quality, conference-ready decks.
Topic from the user: "${cleanTopic}"
The user typed only a topic — YOU decide the best structure, depth and visual treatment. The deck must be complete and ready to present with no edits.

Content standards:
- Create ${countRule}. ${langRule}
${isBatch ? `- This is PART of a larger ${batchTotal}-slide deck. Write ONLY slides ${batchStart + 1} to ${batchStart + outline.length} (follow the outline given), continuing the story without repeating earlier topics. ${batchStart === 0 ? 'Slide 1 is the title slide.' : 'Do not write a title slide.'} ${batchStart + outline.length >= batchTotal ? 'The last slide is the conclusion.' : 'Do NOT write a conclusion or summary slide.'}` : ''}
- Narrative arc: title → why it matters / context → agenda-style overview → core concepts → how it works → real examples & numbers → comparison or trade-offs → challenges/risks → trends or roadmap → key takeaways (last slide).
- Every slide carries concrete substance: real mechanisms, named examples, accurate figures or well-known facts, clear cause and effect. Never filler like "Key Value", "Primary Focus", "Stage 1", "Lorem ipsum", or vague claims. If you are not sure of a specific number, describe the idea qualitatively instead of inventing a statistic.
- Slide titles are insight-led headlines (max ~8 words), not bare labels.
- Bullets: 3–5 per slide, each formatted "Short Label: concrete detail" (label ≤ 3 words, whole bullet ≤ 130 characters). Vary sentence structure.
- Tone: ${String(tone).slice(0, 80)}. Category hint: ${String(category).slice(0, 60)}.
- speakerNotes: 2–3 natural sentences the presenter can read aloud.
- Layout: slide 1 = "title"; last slide = "conclusion"; about HALF of the middle slides must be "image-right" (each shows a real photo), the rest rotate through "two-column" (needs 4+ bullets), "content", and occasionally "quote" (a single powerful stat/insight with 3 short supporting phrases). Never put two non-image slides in a row more than twice.
- imageQuery (required for every "image-right" slide): 2–4 plain ENGLISH words naming a concrete, photographable subject that matches the slide (e.g. "radiologist MRI scanner", "solar panel farm", "stock exchange trading floor"), even when the deck is in another language. Never abstract words like "concept", "strategy" or "innovation" alone.
${fixedTheme || isBatch ? '' : `- Pick the single best visual theme for this topic from: ${THEME_LIST_TEXT}.`}

Return ONLY valid JSON:
{
  "deckTitle": "Compelling, topic-specific presentation title",
  ${fixedTheme || isBatch ? '' : '"themeId": "one id from the list",'}
  "slides": [
    {
      "slideNumber": 1,
      "layout": "title | content | two-column | image-right | quote | conclusion",
      "tag": "SHORT SECTION TAG (1-3 words)",
      "title": "Insight-led slide headline",
      "subtitle": "One line of supporting context",
      "bullets": ["Label: concrete detail", "Label: concrete detail", "Label: concrete detail"],
      "visualSuggestion": "Specific diagram/chart that would illustrate this slide",
      "imageKeyword": "2-4 specific words",
      "imageQuery": "concrete English photo search words (image-right slides)",
      "speakerNotes": "..."
    }
  ]
}
For slide 1 (title): title = deckTitle, subtitle = a one-line value proposition, bullets = 3 short descriptors.`;

  const userPrompt = `${outlineOnly ? 'Plan' : 'Build'} the presentation now.
${Array.isArray(outline) && outline.length ? `Follow this slide outline in order:\n${outline.slice(0, 50).map(String).join('\n')}` : ''}`;

  try {
    const { parsed, model } = await generateJson({
      systemInstruction,
      prompt: `${userPrompt}\nTopic: ${cleanTopic}`,
      temperature: outlineOnly ? 0.6 : 0.7,
      validate: outlineOnly
        ? (p) => Array.isArray(p.outline) && p.outline.length > 0
        : (p) => Array.isArray(p.slides) && p.slides.length >= 3
    });

    if (outlineOnly) {
      return res.status(200).json({
        source: 'gemini',
        modelUsed: model,
        deckTitle: str(parsed.deckTitle, 120) || cleanTopic.slice(0, 120),
        themeId: fixedTheme ? themeId : (THEME_IDS.includes(parsed.themeId) ? parsed.themeId : 'corporate-navy'),
        outline: parsed.outline.map((o, i) => `Slide ${i + 1}: ${String(o).replace(/^Slide\s*\d+\s*:\s*/i, '')}`)
      });
    }

    const slides = isBatch
      ? normalizeSlides(parsed.slides, safeCount, batchStart, batchTotal)
      : normalizeSlides(parsed.slides, safeCount);
    return res.status(200).json({
      source: 'gemini',
      modelUsed: model,
      deckTitle: str(parsed.deckTitle, 120) || cleanTopic.slice(0, 120),
      themeId: fixedTheme ? themeId : (THEME_IDS.includes(parsed.themeId) ? parsed.themeId : 'corporate-navy'),
      slides
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      source: 'error',
      error: err.message || 'Deck generation failed.',
      code: err.code
    });
  }
}

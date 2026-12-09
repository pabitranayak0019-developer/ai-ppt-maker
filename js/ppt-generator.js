const PPTGenerator = {
  formatPptBullets(bullets, accentHex) {
    return (bullets || []).map(b => {
      const str = String(b || '');
      const colonIdx = str.indexOf(':');
      if (colonIdx > 0 && colonIdx < 38) {
        return [
          {
            text: str.slice(0, colonIdx + 1),
            options: { bold: true, color: accentHex, bullet: { code: '25CF' } }
          },
          {
            text: `${str.slice(colonIdx + 1)}\n`,
            options: { bold: false }
          }
        ];
      }
      return [
        {
          text: `${str}\n`,
          options: { bullet: { code: '25CF' } }
        }
      ];
    }).flat();
  },

  async buildAndDownload(state) {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    pptx.author = 'SlideForge AI';
    pptx.title = state.deckTitle;

    const theme = getThemeById(state.themeId);
    const cleanHex = (hex) => (hex || '#0f172a').replace('#', '');

    for (let i = 0; i < state.slides.length; i++) {
      const s = state.slides[i];
      const slide = pptx.addSlide();

      const bgHex = cleanHex(s.customBg || theme.bg);
      const cardBgHex = cleanHex(theme.bg2);
      const textHex = cleanHex(theme.text);
      const accentHex = cleanHex(s.customAccent || theme.accent);

      slide.background = { color: bgHex };

      if (s.speakerNotes) {
        slide.addNotes(s.speakerNotes);
      }

      // Top Accent Bar
      slide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0, w: '100%', h: 0.08,
        fill: { color: accentHex }
      });

      if (s.layout === 'title' || s.layout === 'conclusion') {
        slide.addText((s.tag || '').toUpperCase(), {
          x: 0.8, y: 1.4, w: 11.7, h: 0.4,
          fontSize: 13, bold: true, color: accentHex, align: 'center', fontFace: state.fontFamily
        });

        slide.addText(s.title, {
          x: 0.8, y: 1.9, w: 11.7, h: 1.5,
          fontSize: 38, bold: true, color: textHex, align: 'center', fontFace: state.fontFamily
        });

        slide.addShape(pptx.ShapeType.rect, {
          x: 6.15, y: 3.45, w: 1.0, h: 0.06,
          fill: { color: accentHex }
        });

        if (s.subtitle) {
          slide.addText(s.subtitle, {
            x: 1.5, y: 3.65, w: 10.3, h: 0.8,
            fontSize: 18, color: textHex, align: 'center', fontFace: state.fontFamily
          });
        }

        if (s.bullets && s.bullets.length) {
          slide.addText(s.bullets.join('   •   '), {
            x: 1.2, y: 4.75, w: 10.9, h: 0.6,
            fontSize: 14, bold: true, color: accentHex, align: 'center', fontFace: state.fontFamily
          });
        }
      } else if (s.layout === 'two-column') {
        this.addHeader(slide, s, textHex, accentHex, state.fontFamily);
        const mid = Math.ceil((s.bullets || []).length / 2);

        slide.addShape(pptx.ShapeType.rect, {
          x: 0.7, y: 2.0, w: 5.75, h: 4.55,
          fill: { color: cardBgHex },
          line: { color: accentHex, width: 1 }
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: 6.85, y: 2.0, w: 5.75, h: 4.55,
          fill: { color: cardBgHex },
          line: { color: accentHex, width: 1 }
        });

        slide.addText(this.formatPptBullets((s.bullets || []).slice(0, mid), accentHex), {
          x: 0.9, y: 2.2, w: 5.35, h: 4.15,
          fontSize: 15, color: textHex, valign: 'top', fontFace: state.fontFamily
        });
        slide.addText(this.formatPptBullets((s.bullets || []).slice(mid), accentHex), {
          x: 7.05, y: 2.2, w: 5.35, h: 4.15,
          fontSize: 15, color: textHex, valign: 'top', fontFace: state.fontFamily
        });
      } else if (s.layout === 'image-right') {
        this.addHeader(slide, s, textHex, accentHex, state.fontFamily, 7.2);
        slide.addText(this.formatPptBullets(s.bullets, accentHex), {
          x: 0.7, y: 2.1, w: 7.1, h: 4.5,
          fontSize: 16, color: textHex, valign: 'top', fontFace: state.fontFamily
        });

        const imgSource = s.imageUrl || AIService.generateTopicVisualDataUrl({
          topic: state.deckTitle,
          slideTitle: s.title,
          visualSuggestion: s.visualSuggestion,
          imageKeyword: s.imageKeyword,
          slideIndex: i,
          themeId: state.themeId
        });

        if (imgSource.startsWith('data:image/')) {
          slide.addImage({
            data: imgSource,
            x: 8.05, y: 1.5, w: 4.6, h: 3.0
          });
        } else {
          try {
            slide.addImage({
              path: imgSource,
              x: 8.05, y: 1.5, w: 4.6, h: 3.0
            });
          } catch (err) {
            slide.addShape(pptx.ShapeType.rect, {
              x: 8.05, y: 1.5, w: 4.6, h: 3.0,
              fill: { color: cardBgHex },
              line: { color: accentHex, width: 1.5 }
            });
          }
        }
      } else if (s.layout === 'quote') {
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.9, y: 1.8, w: 0.12, h: 3.4,
          fill: { color: accentHex }
        });
        slide.addText(`"${s.title}"`, {
          x: 1.3, y: 1.8, w: 10.8, h: 2.4,
          fontSize: 28, italic: true, bold: true, color: textHex, fontFace: state.fontFamily
        });
        slide.addText(`— ${s.subtitle || s.bullets[0] || ''}`, {
          x: 1.3, y: 4.4, w: 10.8, h: 0.7,
          fontSize: 18, color: accentHex, fontFace: state.fontFamily
        });
      } else {
        this.addHeader(slide, s, textHex, accentHex, state.fontFamily);
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.7, y: 2.05, w: 11.9, h: 4.5,
          fill: { color: cardBgHex },
          line: { color: accentHex, width: 1 }
        });

        slide.addText(this.formatPptBullets(s.bullets, accentHex), {
          x: 0.95, y: 2.25, w: 11.4, h: 4.1,
          fontSize: 17, color: textHex, valign: 'top', fontFace: state.fontFamily
        });
      }

      slide.addText(`${state.deckTitle}  |  Slide ${i + 1} of ${state.slides.length}`, {
        x: 0.7, y: 6.95, w: 11.9, h: 0.35,
        fontSize: 10, color: textHex, align: 'right', fontFace: state.fontFamily
      });
    }

    const filename = `${state.deckTitle.replace(/[^a-z0-9]/gi, '_')}.pptx`;
    await pptx.writeFile({ fileName: filename });
  },

  addHeader(slide, s, textHex, accentHex, fontFamily, width = 11.8) {
    slide.addText((s.tag || '').toUpperCase(), {
      x: 0.7, y: 0.42, w: width, h: 0.32,
      fontSize: 11, bold: true, color: accentHex, fontFace: fontFamily
    });
    slide.addText(s.title, {
      x: 0.7, y: 0.76, w: width, h: 0.72,
      fontSize: 25, bold: true, color: textHex, fontFace: fontFamily
    });
    if (s.subtitle) {
      slide.addText(s.subtitle, {
        x: 0.7, y: 1.46, w: width, h: 0.38,
        fontSize: 13, italic: true, color: textHex, fontFace: fontFamily
      });
    }
  }
};

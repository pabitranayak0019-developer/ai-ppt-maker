const PDFExporter = {
  async exportToPdf(state) {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
      throw new Error('jsPDF library failed to load.');
    }
    if (typeof html2canvas !== 'function') {
      throw new Error('html2canvas library failed to load.');
    }
    if (!state || !Array.isArray(state.slides) || state.slides.length === 0) {
      throw new Error('No slides available to export.');
    }

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [1280, 720]
    });

    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'fixed';
    tempContainer.style.left = '-9999px';
    tempContainer.style.top = '0';
    tempContainer.style.width = '1280px';
    tempContainer.style.height = '720px';
    document.body.appendChild(tempContainer);

    try {
      for (let i = 0; i < state.slides.length; i++) {
        const slideEl = document.createElement('div');
        slideEl.className = 'slide-canvas-16-9';
        slideEl.style.width = '1280px';
        slideEl.style.height = '720px';
        slideEl.style.borderRadius = '0';
        tempContainer.innerHTML = '';
        tempContainer.appendChild(slideEl);

        SlideEditor.renderCanvas(slideEl, state.slides[i], false);

        const canvas = await html2canvas(slideEl, {
          scale: 1.5,
          useCORS: true,
          backgroundColor: null
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        if (i > 0) pdf.addPage([1280, 720], 'landscape');
        pdf.addImage(imgData, 'JPEG', 0, 0, 1280, 720);
      }

      const safeName = (state.deckTitle || 'presentation').replace(/[^a-z0-9]/gi, '_');
      pdf.save(`${safeName}.pdf`);
    } finally {
      if (tempContainer.parentNode) {
        tempContainer.parentNode.removeChild(tempContainer);
      }
    }
  }
};
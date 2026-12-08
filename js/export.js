const PDFExporter = {
  async exportToPdf(state) {
    const { jsPDF } = window.jspdf;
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

    const originalIndex = state.currentIndex;

    try {
      for (let i = 0; i < state.slides.length; i++) {
        state.currentIndex = i;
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

      const filename = `${state.deckTitle.replace(/[^a-z0-9]/gi, '_')}.pdf`;
      pdf.save(filename);
    } finally {
      state.currentIndex = originalIndex;
      document.body.removeChild(tempContainer);
    }
  }
};
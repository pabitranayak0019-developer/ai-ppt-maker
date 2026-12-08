const PPT_THEMES = [
  { id: 'corporate-navy', name: 'Executive Navy', category: 'Corporate', bg: '#0f172a', bg2: '#1e293b', text: '#f8fafc', accent: '#38bdf8', font: 'Inter' },
  { id: 'modern-indigo', name: 'SaaS Indigo Glow', category: 'Modern', bg: '#111827', bg2: '#312e81', text: '#ffffff', accent: '#818cf8', font: 'Space Grotesk' },
  { id: 'minimal-alabaster', name: 'Swiss Minimal Light', category: 'Minimal', bg: '#ffffff', bg2: '#f1f5f9', text: '#0f172a', accent: '#2563eb', font: 'Inter' },
  { id: 'dark-cyber', name: 'Cyberpunk Matrix', category: 'Dark', bg: '#050811', bg2: '#0f172a', text: '#e2e8f0', accent: '#10b981', font: 'Space Grotesk' },
  { id: 'academic-oxford', name: 'Oxford Academic', category: 'Academic', bg: '#faf8f5', bg2: '#eae4d7', text: '#1c1917', accent: '#991b1b', font: 'Playfair Display' },
  { id: 'creative-sunset', name: 'Coral Sunset Gradient', category: 'Creative', bg: '#2a081d', bg2: '#4c0519', text: '#fff1f2', accent: '#fb7185', font: 'Inter' },
  { id: 'corporate-slate', name: 'Boardroom Slate', category: 'Corporate', bg: '#1e293b', bg2: '#334155', text: '#f8fafc', accent: '#f59e0b', font: 'Inter' },
  { id: 'modern-teal', name: 'BioTech Emerald', category: 'Modern', bg: '#042f2e', bg2: '#115e59', text: '#f0fdfa', accent: '#2dd4bf', font: 'Inter' },
  { id: 'minimal-paper', name: 'Warm Editorial Paper', category: 'Minimal', bg: '#fdfbf7', bg2: '#f3efe6', text: '#292524', accent: '#d97706', font: 'Playfair Display' },
  { id: 'dark-obsidian', name: 'Obsidian Gold', category: 'Dark', bg: '#09090b', bg2: '#18181b', text: '#fafafa', accent: '#eab308', font: 'Playfair Display' },
  { id: 'academic-cobalt', name: 'Research Cobalt', category: 'Academic', bg: '#eff6ff', bg2: '#dbeafe', text: '#1e3a8a', accent: '#1d4ed8', font: 'Inter' },
  { id: 'creative-aurora', name: 'Northern Aurora', category: 'Creative', bg: '#0b132b', bg2: '#1c2541', text: '#ffffff', accent: '#00f5d4', font: 'Space Grotesk' },
  { id: 'corporate-forest', name: 'ESG Sustain Green', category: 'Corporate', bg: '#052e16', bg2: '#14532d', text: '#f0fdf4', accent: '#4ade80', font: 'Inter' },
  { id: 'modern-violet', name: 'AI Neural Violet', category: 'Modern', bg: '#1e1035', bg2: '#3b0764', text: '#faf5ff', accent: '#c084fc', font: 'Space Grotesk' },
  { id: 'minimal-monochrome', name: 'Pure Monochrome', category: 'Minimal', bg: '#f8fafc', bg2: '#e2e8f0', text: '#09090b', accent: '#475569', font: 'Inter' },
  { id: 'dark-crimson', name: 'Carbon Crimson', category: 'Dark', bg: '#12090d', bg2: '#27111b', text: '#ffe4e6', accent: '#f43f5e', font: 'Inter' },
  { id: 'academic-sage', name: 'University Sage', category: 'Academic', bg: '#f4f7f4', bg2: '#e2ebe2', text: '#1a2e1a', accent: '#15803d', font: 'Playfair Display' },
  { id: 'creative-electric', name: 'Electric Tangerine', category: 'Creative', bg: '#171717', bg2: '#262626', text: '#ffffff', accent: '#f97316', font: 'Space Grotesk' },
  { id: 'corporate-royal', name: 'Global Finance Royal', category: 'Corporate', bg: '#172554', bg2: '#1e3a8a', text: '#eff6ff', accent: '#60a5fa', font: 'Inter' },
  { id: 'modern-sky', name: 'Cloud Horizon', category: 'Modern', bg: '#f0f9ff', bg2: '#e0f2fe', text: '#0c4a6e', accent: '#0284c7', font: 'Inter' },
  { id: 'dark-nebula', name: 'Deep Space Nebula', category: 'Dark', bg: '#0c0a1d', bg2: '#1e1b4b', text: '#e0e7ff', accent: '#38bdf8', font: 'Space Grotesk' },
  { id: 'creative-magenta', name: 'Studio Magenta', category: 'Creative', bg: '#2e1065', bg2: '#4c1d95', text: '#fdf4ff', accent: '#e879f9', font: 'Inter' }
];

function getThemeById(id) {
  return PPT_THEMES.find(t => t.id === id) || PPT_THEMES[0];
}
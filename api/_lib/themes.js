// Theme ids must match js/templates.js. The model picks the best fit per topic.
export const THEMES = [
  ['corporate-navy', 'dark navy, executive, business/strategy/finance'],
  ['modern-indigo', 'dark indigo, SaaS/startup/product'],
  ['minimal-alabaster', 'clean white, minimal, general purpose'],
  ['dark-cyber', 'dark green matrix, cybersecurity/hacking/dev'],
  ['academic-oxford', 'cream serif, history/literature/humanities'],
  ['creative-sunset', 'coral dark, creative/lifestyle/marketing'],
  ['corporate-slate', 'slate+amber, operations/consulting'],
  ['modern-teal', 'emerald dark, biotech/health/medicine'],
  ['minimal-paper', 'warm paper serif, editorial/culture/arts'],
  ['dark-obsidian', 'black+gold, luxury/investing/premium'],
  ['academic-cobalt', 'light blue, science/education/research'],
  ['creative-aurora', 'navy+cyan, innovation/space/future'],
  ['corporate-forest', 'green, environment/ESG/agriculture/sustainability'],
  ['modern-violet', 'violet dark, AI/machine learning/data'],
  ['minimal-monochrome', 'mono gray, architecture/design/law'],
  ['dark-crimson', 'crimson dark, sports/defence/bold'],
  ['academic-sage', 'sage green serif, nature/biology/ecology'],
  ['creative-electric', 'orange on black, energy/events/youth'],
  ['corporate-royal', 'royal blue, banking/government/insurance'],
  ['modern-sky', 'light sky blue, travel/weather/cloud/IT'],
  ['dark-nebula', 'deep space, astronomy/physics/gaming'],
  ['creative-magenta', 'magenta purple, fashion/entertainment/social']
];
export const THEME_IDS = THEMES.map((t) => t[0]);
export const THEME_LIST_TEXT = THEMES.map(([id, d]) => `${id} (${d})`).join('; ');

/* Settings a non-programmer may change.
   guide: the placeholder guide. When the college approves Palmer, change name, emoji and role here.
   portraits: painted portraits in art/portraits/ (pc_<id>_<mood>.webp). Set false to fall back to emoji medallions. */
PC.configure({
  version: '1.0.0',
  verifiedOn: '2026-12-09',
  guide: { name: 'Guide', emoji: '🐾', role: 'Your guide (placeholder)', placeholder: true },
  portraits: true,
  portraitPath: 'art/portraits/pc_{id}_{mood}.webp',
  moods: ['neutral', 'worried', 'doubtful', 'hopeful']
});

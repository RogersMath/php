#!/usr/bin/env python3
"""Reading-level check for everything a student reads. Target: grade 4 to 6.

    python3 tools/readability.py [build folder] [--lines N] [--words]

Two measures, because short sentences alone don't make text easy:
- Flesch-Kincaid grade (sentence length and syllables).
- New Dale-Chall score (how many words fall outside the ~3,000 words most 4th graders know,
  tools/dale-chall-words.txt). Scores: 4.9 or less = grade 4 and below, 5.0-5.9 = grades 5-6,
  6.0-6.9 = grades 7-8. --words lists each group's unfamiliar words.
Fails (exit 1) if a group's FK grade is above 5.5 or its Dale-Chall score is above 5.6 (the middle
of the grade 5-6 band), a single line scores above FK grade 10, or a jargon word appears. Needs: pip install cmudict (syllable counts)
"""
import json, re, subprocess, sys
from collections import defaultdict
from pathlib import Path
import cmudict

TARGET, LINE_MAX, DC_MAX = 5.5, 10.0, 5.6   # FK grade per group, FK per line, Dale-Chall per group
# (FK on one short line swings with a single name or long word, so the line alarm only catches real monsters)
# Words that need a subject class to understand. Say what they mean instead.
JARGON = r"""reconcil\w* vendor\w* double-bill\w* overbill\w* bookkeep\w* CPA network\w* \
prerequisite\w* corequisite\w* co-requisite\w* matriculat\w* articulat\w* transcript\w* credit\s?hours? \
FAFSA SAP satisfactory\s+academic remediat\w* developmental curricul\w* pedagog\w* metacogni\w* \
retrieval\s+practice spaced\s+practice interleav\w* cognitive critical\s+thinking professionalism \
withdrawal limited[- ]access accreditation enrollment\s+status diagnos\w* HVAC NCLEX TEAS pathway\w* \
Occupational\s+Outlook expected\s+family\s+contribution EFC SAI dependency\s+override""".split()
# A jargon word is fine when the same line explains it in plain words: list the explained forms here.
EXPLAINED = []

EASY = set((Path(__file__).resolve().parent / 'dale-chall-words.txt').read_text().split())
# College words every student meets in their first week. The game uses them on purpose, in plain sentences.
CONTEXT = set("""college campus class classes semester term advisor advisors tutor tutors tutoring degree program
programs scholarship scholarships financial aid grade grades exam exams quiz quizzes final finals nursing nurse
career careers counselor counselors notebook okay ok hey yeah yep nope gonna wanna kinda email online
paw paws panther panthers student students professor professors math problem problems
actually practice practicing doing hi mom dad laptop phone video videos app apps text texted chat whatever huh
alright skill skills experience apply schedule
tuan danielle marcus sofia grace anjali rafa nate palmer""".split())

def base_forms(w):
    w = w.lower().replace("’", "'")
    w = {"can't": 'can', "won't": 'will', "shan't": 'shall'}.get(w, w)
    w = w[:-3] if w.endswith("n't") else re.sub(r"'(s|ll|re|ve|d|m)$", '', w)
    yield w
    for suf, rep in (('ies', 'y'), ('es', ''), ('s', ''), ('ied', 'y'), ('ed', ''), ('ed', 'e'), ('ing', ''), ('ing', 'e'),
                     ('er', ''), ('er', 'e'), ('est', ''), ('ly', ''), ('ier', 'y'), ('iest', 'y')):
        if w.endswith(suf) and len(w) - len(suf) >= 3:
            yield w[: -len(suf)] + rep
    if re.match(r'.*(.)\1(ed|ing|er)$', w):  # stopped, running
        yield re.sub(r'(.)\1(ed|ing|er)$', r'\1', w)

def familiar(w, first):
    if w[0].isdigit() or (len(w) > 1 and w.isupper()):   # numbers, PBSC
        return True
    if w[0].isupper() and not first:   # names: Anjali
        return True
    return any(b in EASY or b in CONTEXT for b in base_forms(w))

def dale_chall(t):
    t = re.sub(r'\{\w+\}', 'friend', t).replace('’', "'")
    t = re.sub(r'[“”"‘]', ' ', t)
    sents = [x for x in re.split(r'(?<=[.?!])\s+|\s*[:;—]\s*', t) if re.search(r'[A-Za-z]', x)]
    words, hard = 0, []
    for sent in sents:
        for k, w in enumerate(re.findall(r"[^\W_][^\W_'’]*(?:['’][^\W_]+)*", sent)):
            words += 1
            for part in w.split('-'):
                if part and not familiar(part, k == 0):
                    hard.append(part.lower()); break
    pdw = 100 * len(hard) / max(1, words)
    score = 0.1579 * pdw + 0.0496 * words / max(1, len(sents)) + (3.6365 if pdw > 5 else 0)
    return round(score, 1), round(pdw, 1), hard

root = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else None
nlines = int(sys.argv[sys.argv.index('--lines') + 1]) if '--lines' in sys.argv else 15
here = Path(__file__).resolve().parent
items = json.loads(subprocess.check_output(['node', str(here / 'dump-text.js')] + ([root] if root else [])))

CMU = cmudict.dict()
def syllables(w):
    w = w.lower().strip("'’-")
    if w in CMU:
        return min(sum(ch[-1].isdigit() for ch in p) for p in CMU[w])
    if '-' in w:
        return sum(syllables(x) for x in w.split('-') if x)
    groups = re.findall(r'[aeiouy]+', w)  # fallback for words not in the dictionary
    n = len(groups) - (1 if w.endswith('e') and not w.endswith(('le', 'ee')) and len(groups) > 1 else 0)
    return max(1, n)

def grade(t):
    # Flesch-Kincaid grade: 0.39 (words/sentences) + 11.8 (syllables/word) - 15.59
    t = re.sub(r'[“”"‘’]', '', t).replace('’', "'")
    sents = [s for s in re.split(r'(?<=[.?!])\s+|\s*[:;—]\s*', t) if re.search(r'[A-Za-z0-9]', s)]
    words = re.findall(r"[A-Za-z0-9][A-Za-z0-9'’-]*", t)
    if not words:
        return 0.0
    syl = sum(syllables(w) if not w[0].isdigit() else 2 for w in words)
    return round(0.39 * len(words) / max(1, len(sents)) + 11.8 * syl / len(words) - 15.59, 1)

groups = defaultdict(list)
for it in items:
    groups[it['where']].append(it)
bad = []
print(f"{'group':24} {'words':>6} {'FK grade':>9} {'Dale-Chall':>11} {'% unfamiliar':>13} {'longest sentence':>17}")
wordlists = {}
for g, its in sorted(groups.items()):
    text = ' '.join(i['text'] if i['text'].rstrip()[-1:] in '.?!”' else i['text'] + '.' for i in its)
    fk = grade(text)
    sents = [s for s in re.split(r'(?<=[.?!])\s+', text) if s]
    longest = max(len(s.split()) for s in sents)
    dc, pdw, hard = dale_chall(text); wordlists[g] = hard
    flag = '  <-- above target' if fk > TARGET or dc > DC_MAX else ''
    print(f"{g:24} {len(text.split()):6} {fk:9.1f} {dc:11.1f} {pdw:13.1f} {longest:17}{flag}")
    if fk > TARGET:
        bad.append(f'{g}: FK grade {fk:.1f}')
    if dc > DC_MAX:
        bad.append(f'{g}: Dale-Chall {dc:.1f}')

if '--words' in sys.argv:
    from collections import Counter
    print('\nUnfamiliar words by group (count):')
    for g, hard in sorted(wordlists.items()):
        print(f'  {g}: ' + ', '.join(f'{w}' + (f' {n}' if n > 1 else '') for w, n in Counter(hard).most_common()))

scored = sorted(((grade(i['text']), i) for i in items if len(i['text'].split()) >= 6), key=lambda x: -x[0])
print(f'\nHardest {nlines} lines:')
for fk, i in scored[:nlines]:
    print(f"  {fk:5.1f}  [{i['where']} {i['kind']}] {i['text'][:150]}")
over = [(fk, i) for fk, i in scored if fk > LINE_MAX]
bad += [f"line above grade {LINE_MAX:.0f} ({fk:.1f}): {i['where']}: {i['text'][:80]}" for fk, i in over]

jar = re.compile(r'\b(' + '|'.join(JARGON) + r')\b', re.I)
hits = [(m.group(0), i) for i in items for m in [jar.search(i['text'])] if m]
if hits:
    print('\nJargon to replace or explain:')
    for w, i in hits:
        print(f"  {w!r:22} [{i['where']} {i['kind']}] {i['text'][:110]}")
bad += [f"jargon {w!r} in {i['where']}" for w, i in hits]

print('\nPASSED' if not bad else f'\nFAILED: {len(bad)} issue(s)')
sys.exit(1 if bad else 0)

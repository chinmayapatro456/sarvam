# Prelims PYQ Quiz

A static, single-page quiz for **UPSC Civil Services Prelims** previous year questions — 1,242 questions from **2011 to 2025**, playable **year-wise** and **topic-wise**, with a 3D animated interface.

No build step, no framework, no backend. Five files, straight onto GitHub Pages.

---

## What's inside

| File | Purpose |
|---|---|
| `index.html` | Markup for every screen (home, year picker, subject/topic picker, quiz, results) |
| `style.css` | Design system: dark aurora theme, 3D cubes, glass cards, responsive layout |
| `app.js` | Quiz engine, routing, timers, scoring, local-storage progress, 3D canvas background |
| `data.js` | The question bank (1,242 questions) plus subject/topic/year metadata |
| `README.md` | This file |
| `.nojekyll` | Tells GitHub Pages to serve files as-is (no Jekyll processing) |

Total payload is about **540 KB**, all of it static — it loads instantly on a phone.

---

## Features

**Practice modes**
- **Year-wise** — any paper from 2011 to 2025, questions in paper order or shuffled.
- **Topic-wise** — 8 subjects, 76 topics. Drill a single topic (e.g. *Fundamental Rights*, 13 questions) or a whole subject.
- **Full Paper Mock** — the 2025, 2024 and 2023 papers end to end.
- **Rapid Fire** — 20 random questions from the whole bank, 20 seconds each.

**In the quiz**
- Instant feedback with the correct option highlighted.
- Live score, current streak and best streak.
- Optional per-question timer (off / 30s / 60s) with a low-time warning.
- Skip, quit-and-score, and keyboard play (`1`–`4` or `A`–`D`, `Enter` for next).
- Progress bar and question counter.

**After the quiz**
- Animated score ring, accuracy, correct/wrong/skipped split, total time.
- Full answer review — every question, the key, and what you picked.
- **Retry the misses** — rebuilds a quiz from only the questions you got wrong.
- Best score per collection, saved in `localStorage` (no account, no server, no tracking).

**Look and feel**
- 3D particle field with perspective projection and mouse parallax on a `<canvas>`.
- CSS 3D wireframe cubes and orbit rings on the landing screen.
- Pointer-tracked tilt on cards, 3D card-flip transitions between questions, confetti burst on a good score.
- `prefers-reduced-motion` respected, plus a motion toggle in the header.
- Responsive from 360 px phones to wide desktops; visible focus states and ARIA live feedback.

---

## Deploy to GitHub Pages

### Option A — web interface (no terminal)

1. Create a new repository, e.g. `prelims-pyq-quiz`, public.
2. **Add file → Upload files**, drop in `index.html`, `style.css`, `app.js`, `data.js`, `.nojekyll` (and this `README.md`).
3. Commit.
4. **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, Folder = `/ (root)`. Save.
5. Wait a minute. The site appears at `https://<your-username>.github.io/prelims-pyq-quiz/`.

### Option B — command line

```bash
cd prelims-pyq-quiz
git init
git add .
git commit -m "Prelims PYQ quiz: 1,242 questions, 2011-2025"
git branch -M main
git remote add origin https://github.com/<your-username>/prelims-pyq-quiz.git
git push -u origin main
```

Then enable Pages as in step 4 above.

### Run it locally

Any static server works — `file://` will also open it, but a server is closer to production:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

---

## How the question bank was built

The source is a 462-page PDF compilation of UPSC Prelims papers. Text was extracted page by page, then parsed section by section:

- **2011 – 2022** — taken from the subject-wise sections of the compilation, so every question carries the book's own **subject** and **topic** heading plus its **year** tag. Answer keys were parsed from the key blocks that follow each section. 944 questions.
- **2023, 2024, 2025** — the three complete papers at the front of the compilation, parsed with their official answer keys. 298 questions.

These recent three papers are labelled **"Full paper"** rather than given a subject tag, because those papers mix current affairs and multi-subject questions and an automatic subject guess would be wrong often enough to mislead. Year-wise practice and full mocks work exactly as expected for them; topic-wise practice covers 2011–2022.

Every question was de-duplicated, cleaned of PDF artefacts (page headers, stray markers, table spill-over) and checked for a valid answer index. The answer index refers to the **original** option order; option order is shuffled at runtime and the answer index is remapped, so shuffling can never break the key.

---

## Editing or extending the bank

`data.js` sets two globals.

```js
window.QUIZ_META = {
  subjects: [
    { id:'polity', name:'Polity', icon:'⚖', color:'#60a5fa', count:149,
      topics:[ { n:"Parliament", c:38 }, { n:"Fundamental Rights", c:13 } ] }
  ],
  years: [2025, 2024, 2023, /* ... */ 2011]
};

window.QUIZ_DATA = [
  [2021, 3, 1, 'Question text?', ['Option A','Option B','Option C','Option D'], 1]
];
```

A question row is `[year, subjectIndex, topicIndex, question, [four options], answerIndex]`.

- `subjectIndex` indexes `QUIZ_META.subjects`; `topicIndex` indexes that subject's `topics`.
- Use `-1, -1` for both to mark a question as a **full-paper** question (no subject/topic tag).
- `answerIndex` is `0`–`3` (`0` = option A).
- Options must be exactly four. Text is inserted with HTML escaping, so quotes and angle brackets are safe.

Adding a subject or topic only needs the `QUIZ_META` entry; counts on the home screen and pickers are read from the data itself where they matter.

---

## Browser support

Evergreen Chrome, Edge, Firefox and Safari. Uses `color-mix()` for accent tinting (falls back to the base border where unsupported), `backdrop-filter` only in the sticky header, and canvas 2D for all animation — no WebGL, so it runs on low-end phones.

---

## Credits and disclaimer

Questions are from the **UPSC Civil Services Preliminary Examination** papers, 2011–2025, as compiled in a commercial PYQ book. Answer keys follow the official UPSC keys. The material is reproduced here for personal practice and study; it is not affiliated with, endorsed by, or published by the UPSC. If you plan to distribute this publicly at scale, check the rights on the source compilation first.

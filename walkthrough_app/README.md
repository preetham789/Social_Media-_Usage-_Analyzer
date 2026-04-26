# LeetCode Walkthrough Studio

This is a static frontend for turning coding interview problems into crisp animated walkthroughs.

## What It Includes

- scene-by-scene navigation for problem, examples, intuition, algorithm, dry run, and complexity
- animated state visuals for arrays, hash maps, stacks, and binary-search pointers
- video studio with storyboard preview and browser-side WebM export
- sample walkthroughs for:
  - Two Sum
  - Valid Parentheses
  - Binary Search
- imported catalog entries from `ultimate_75_coding_interview_questions.pdf`

## Files

- `index.html` - application shell
- `styles.css` - visual system, layout, and transitions
- `problem-data.js` - reusable walkthrough data model and seeded problems
- `app.js` - rendering, scene switching, and dry run playback logic
- `video-export.js` - canvas renderer and WebM recording pipeline

## Run Locally

Open `index.html` directly in your browser, or from the repository root run:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000/walkthrough_app/`.

## Export Video

Use the `Video Studio` section to:

- preview the timed explainer storyboard on a 16:9 canvas
- export the selected walkthrough as a silent `.webm` video

Notes:

- export relies on browser `MediaRecorder` support
- the current export format is `WebM` rather than `MP4`
- keep the tab open until the recording finalizes and the download starts
- the attached PDF imports title and category data, but not full statements or official solutions

## Extend It

Add more walkthroughs by following the object structure in `problem-data.js`. Each problem defines:

- statement, tags, and constraints
- examples
- intuition bullets
- algorithm steps and pseudocode
- complexity summary
- dry run frames with visual state snapshots

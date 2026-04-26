(function () {
  const canvas = document.getElementById("video-canvas");
  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");
  const elements = {
    problemSelect: document.getElementById("problem-select"),
    previewButton: document.getElementById("preview-video"),
    exportButton: document.getElementById("export-video"),
    stopButton: document.getElementById("stop-video"),
    meta: document.getElementById("video-meta"),
    phase: document.getElementById("video-phase"),
    status: document.getElementById("video-status"),
    progressFill: document.getElementById("video-progress-fill"),
    progressLabel: document.getElementById("video-progress-label"),
    progressValue: document.getElementById("video-progress-value"),
  };

  const palette = {
    bgTop: "#fff7eb",
    bgBottom: "#f4eadb",
    ink: "#15233a",
    muted: "#5f6d7a",
    panel: "rgba(255, 253, 248, 0.94)",
    panelStrong: "#fffdf8",
    panelDark: "#12233b",
    border: "rgba(21, 35, 58, 0.12)",
    accent: "#ff7a59",
    accentDeep: "#d95f3f",
    teal: "#1b8f87",
    gold: "#f2b84b",
    navy: "#192c46",
    success: "#0f9d7a",
    white: "#ffffff",
    codeMuted: "rgba(248, 251, 255, 0.52)",
  };

  const state = {
    isPlaying: false,
    isRecording: false,
    cancelSave: false,
    startedAt: 0,
    rafId: 0,
    scenes: [],
    totalDurationMs: 0,
    problem: null,
    recorder: null,
    chunks: [],
    stream: null,
  };

  initializeVideoStudio();

  function initializeVideoStudio() {
    elements.previewButton.addEventListener("click", () => startPlayback(false));
    elements.exportButton.addEventListener("click", () => startPlayback(true));
    elements.stopButton.addEventListener("click", stopPlayback);
    elements.problemSelect.addEventListener("change", () => {
      if (!state.isPlaying) {
        updateMetaForSelection();
        drawPosterFrame(selectedProblem());
      }
    });

    updateMetaForSelection();
    drawPosterFrame(selectedProblem());

    if (!supportsWebMRecording()) {
      elements.exportButton.disabled = true;
      elements.status.textContent =
        "Preview is ready. WebM export needs a browser with MediaRecorder support.";
    }
  }

  function selectedProblem() {
    const index = Number(elements.problemSelect.value || 0);
    return window.problemWalkthroughs[index] || window.problemWalkthroughs[0];
  }

  function supportsWebMRecording() {
    return Boolean(window.MediaRecorder && canvas.captureStream);
  }

  function chooseMimeType() {
    if (!window.MediaRecorder) {
      return "";
    }

    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];

    if (typeof window.MediaRecorder.isTypeSupported !== "function") {
      return candidates[candidates.length - 1];
    }

    return candidates.find((candidate) => window.MediaRecorder.isTypeSupported(candidate)) || "";
  }

  function updateMetaForSelection() {
    const problem = selectedProblem();
    const scenes = buildStoryboard(problem);
    const suffix = problem.catalogOnly ? " • catalog scaffold" : "";
    elements.meta.textContent = `${problem.title} • ${scenes.length} scenes • ~${formatDuration(
      totalDuration(scenes)
    )} • 1280x720 WebM${suffix}`;
    if (!state.isPlaying) {
      elements.phase.textContent = "Poster Frame";
      setProgress(0, "Idle");
    }
  }

  async function startPlayback(recordVideo) {
    if (state.isPlaying) {
      return;
    }

    const problem = selectedProblem();
    const scenes = buildStoryboard(problem);

    state.problem = problem;
    state.scenes = scenes;
    state.totalDurationMs = totalDuration(scenes);
    state.startedAt = 0;
    state.cancelSave = false;
    state.isPlaying = true;
    state.isRecording = recordVideo;

    updateControls();
    const suffix = problem.catalogOnly ? " • catalog scaffold" : "";
    elements.meta.textContent = `${problem.title} • ${scenes.length} scenes • ~${formatDuration(
      state.totalDurationMs
    )} • 1280x720 WebM${suffix}`;

    if (recordVideo) {
      if (!supportsWebMRecording()) {
        state.isPlaying = false;
        state.isRecording = false;
        updateControls();
        elements.status.textContent =
          "This browser cannot export WebM video. Preview still works normally.";
        return;
      }

      elements.status.textContent = problem.catalogOnly
        ? "Recording a scaffolded WebM from the PDF catalog entry. Replace the placeholders later for a full explainer."
        : "Recording the storyboard to WebM. Keep this tab open until the export finishes.";
      try {
        await beginRecording(problem);
      } catch (error) {
        state.isPlaying = false;
        state.isRecording = false;
        updateControls();
        elements.status.textContent = `Recording failed: ${error.message}`;
        return;
      }
    } else {
      elements.status.textContent = problem.catalogOnly
        ? "Previewing the scaffolded explainer imported from the PDF catalog."
        : "Previewing the scripted explainer on the export canvas.";
    }

    state.rafId = window.requestAnimationFrame(renderPlaybackFrame);
  }

  function stopPlayback() {
    if (!state.isPlaying) {
      return;
    }

    window.cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    state.isPlaying = false;

    if (state.isRecording && state.recorder && state.recorder.state !== "inactive") {
      state.cancelSave = true;
      elements.status.textContent = "Stopping the export and discarding the unfinished video...";
      state.recorder.stop();
      return;
    }

    state.isRecording = false;
    updateControls();
    elements.status.textContent = "Preview stopped.";
    elements.phase.textContent = "Poster Frame";
    setProgress(0, "Idle");
    drawPosterFrame(selectedProblem());
  }

  function renderPlaybackFrame(timestamp) {
    if (!state.isPlaying) {
      return;
    }

    if (!state.startedAt) {
      state.startedAt = timestamp;
    }

    const elapsedMs = Math.min(timestamp - state.startedAt, state.totalDurationMs);
    const timeline = locateScene(state.scenes, elapsedMs);
    renderSceneFrame(state.problem, timeline.scene, timeline.sceneElapsedMs, elapsedMs, timeline.index);

    const progress = elapsedMs / state.totalDurationMs;
    elements.phase.textContent = `${timeline.index + 1}/${state.scenes.length} • ${timeline.scene.label}`;
    setProgress(progress, state.isRecording ? "Recording" : "Previewing");

    if (elapsedMs >= state.totalDurationMs) {
      finishPlaybackNaturally();
      return;
    }

    state.rafId = window.requestAnimationFrame(renderPlaybackFrame);
  }

  function finishPlaybackNaturally() {
    window.cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    state.isPlaying = false;
    elements.phase.textContent = `${state.scenes.length}/${state.scenes.length} • Complete`;
    setProgress(1, state.isRecording ? "Finalizing" : "Complete");

    if (state.isRecording && state.recorder && state.recorder.state !== "inactive") {
      elements.status.textContent = "Finalizing the WebM export...";
      state.recorder.stop();
      return;
    }

    state.isRecording = false;
    updateControls();
    elements.status.textContent = "Preview complete.";
  }

  function setProgress(progress, label) {
    const safeProgress = clamp(progress, 0, 1);
    elements.progressFill.style.width = `${safeProgress * 100}%`;
    elements.progressLabel.textContent = label;
    elements.progressValue.textContent = `${Math.round(safeProgress * 100)}%`;
  }

  function updateControls() {
    elements.previewButton.disabled = state.isPlaying;
    elements.exportButton.disabled = state.isPlaying || !supportsWebMRecording();
    elements.stopButton.disabled = !state.isPlaying;
  }

  function beginRecording(problem) {
    return new Promise((resolve, reject) => {
      const mimeType = chooseMimeType();
      if (!mimeType) {
        reject(new Error("No supported WebM codec was found in this browser."));
        return;
      }

      const stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000,
      });

      state.chunks = [];
      state.stream = stream;
      state.recorder = recorder;

      recorder.onstart = () => resolve();
      recorder.onerror = (event) => {
        cleanupRecorderResources();
        reject(event.error || new Error("Unknown MediaRecorder error."));
      };
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          state.chunks.push(event.data);
        }
      };
      recorder.onstop = () => finalizeRecording(problem, mimeType);

      recorder.start(250);
    });
  }

  function finalizeRecording(problem, mimeType) {
    const shouldSave = !state.cancelSave && state.chunks.length > 0;
    const wasCancelled = state.cancelSave;
    const recordedChunks = [...state.chunks];

    cleanupRecorderResources();
    state.isRecording = false;
    updateControls();

    if (!shouldSave) {
      elements.status.textContent = wasCancelled
        ? "Export cancelled."
        : "The recording finished, but no video data was captured.";
      elements.phase.textContent = "Poster Frame";
      setProgress(0, "Idle");
      drawPosterFrame(selectedProblem());
      return;
    }

    const blob = new Blob(recordedChunks, { type: mimeType });
    const fileName = `${slugify(problem.title)}-walkthrough.webm`;
    const downloadUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => {
      window.URL.revokeObjectURL(downloadUrl);
    }, 60000);

    elements.status.textContent = `Export complete. Downloaded ${fileName}.`;
    elements.phase.textContent = "Poster Frame";
    setProgress(0, "Idle");
    drawPosterFrame(selectedProblem());
  }

  function cleanupRecorderResources() {
    if (state.stream) {
      state.stream.getTracks().forEach((track) => track.stop());
    }
    state.stream = null;
    state.recorder = null;
    state.chunks = [];
  }

  function buildStoryboard(problem) {
    const scenes = [
      {
        type: "intro",
        label: "Intro",
        durationMs: 3600,
        title: problem.title,
        body: problem.hook,
        caption: "We start with the big picture before touching the code.",
      },
      {
        type: "problem",
        label: "Problem Setup",
        durationMs: 4400,
        title: "Problem Setup",
        body: problem.statement,
        constraints: problem.constraints,
        caption: "Frame the problem clearly so the later steps feel inevitable.",
      },
      ...problem.examples.map((example, index) => ({
        type: "example",
        label: `Example ${index + 1}`,
        durationMs: 3400,
        title: `Example ${index + 1}`,
        example,
        caption: example.explanation,
      })),
      {
        type: "intuition",
        label: "Intuition",
        durationMs: 4400,
        title: "Algorithm Intuition",
        bullets: problem.intuition,
        caption: "The intuition scene explains the leap from brute force to the efficient pattern.",
      },
      {
        type: "algorithm",
        label: "Algorithm",
        durationMs: 5200,
        title: "Solution Plan",
        bullets: problem.algorithm,
        code: problem.pseudocode,
        caption: "A crisp checklist and pseudocode make the implementation predictable.",
      },
      ...problem.dryRun.steps.map((step, index) => ({
        type: "dry-run",
        label: `Dry Run ${index + 1}`,
        durationMs: 3000,
        title: step.title,
        body: step.detail,
        code: problem.pseudocode,
        focusLine: step.focusLine,
        stats: step.stats,
        state: step.state,
        caption: step.detail,
      })),
      {
        type: "complexity",
        label: "Complexity",
        durationMs: 3800,
        title: "Complexity Snapshot",
        body: problem.complexity.explanation,
        time: problem.complexity.time,
        space: problem.complexity.space,
        takeaways: problem.algorithm.slice(0, 3),
        caption: "Close with the final cost and why this strategy earns it.",
      },
    ];

    return scenes;
  }

  function totalDuration(scenes) {
    return scenes.reduce((sum, scene) => sum + scene.durationMs, 0);
  }

  function locateScene(scenes, elapsedMs) {
    let sceneStartMs = 0;

    for (let index = 0; index < scenes.length; index += 1) {
      const scene = scenes[index];
      const sceneEndMs = sceneStartMs + scene.durationMs;

      if (elapsedMs <= sceneEndMs || index === scenes.length - 1) {
        return {
          index,
          scene,
          sceneStartMs,
          sceneElapsedMs: elapsedMs - sceneStartMs,
        };
      }

      sceneStartMs = sceneEndMs;
    }

    return {
      index: 0,
      scene: scenes[0],
      sceneStartMs: 0,
      sceneElapsedMs: 0,
    };
  }

  function drawPosterFrame(problem) {
    drawBackground();
    drawTopBar(problem, "Poster Frame", 0, 0, 1, 1);

    const cardX = 58;
    const cardY = 126;
    const cardWidth = 1164;
    const cardHeight = 472;
    drawPanel(cardX, cardY, cardWidth, cardHeight, palette.panelStrong, palette.border);

    drawTinyLabel("Animated Walkthrough Export", cardX + 34, cardY + 44, palette.accentDeep, 1);
    drawLargeTitle(problem.title, cardX + 34, cardY + 90, 560, 1);
    drawWrappedParagraph(
      problem.statement,
      cardX + 34,
      cardY + 150,
      540,
      28,
      "400 21px 'Segoe UI'",
      palette.muted,
      1,
      6
    );

    const badges = [problem.difficulty, problem.category, ...problem.tags.slice(0, 2)];
    let badgeX = cardX + 34;
    badges.forEach((badge, index) => {
      const width = measurePillWidth(badge);
      drawPill(badgeX, cardY + 300, width, 38, badge, index === 0 ? palette.success : palette.navy, 1);
      badgeX += width + 10;
    });

    drawPanel(cardX + 620, cardY + 34, 510, 186, "#fff8ee", palette.border);
    drawTinyLabel("What the video explains", cardX + 646, cardY + 72, palette.teal, 1);
    drawBulletList(
      [
        "Problem statement and examples",
        "Algorithm intuition and solution plan",
        "Dry run state changes with code focus",
        "Final time and space complexity",
      ],
      cardX + 646,
      cardY + 112,
      456,
      27,
      1,
      4
    );

    drawPanel(cardX + 620, cardY + 242, 510, 186, "#fff8ee", palette.border);
    drawTinyLabel("Export output", cardX + 646, cardY + 280, palette.accentDeep, 1);
    drawWrappedParagraph(
      "A silent .webm video with captions, progress, animated cards, highlighted pseudocode, and state visuals rendered directly in the browser.",
      cardX + 646,
      cardY + 320,
      456,
      28,
      "400 20px 'Segoe UI'",
      palette.muted,
      1,
      5
    );

    drawCaptionBar(
      "Preview the storyboard first, then export a WebM when the pacing feels right.",
      "The export uses the currently selected problem.",
      1
    );
  }

  function renderSceneFrame(problem, scene, sceneElapsedMs, elapsedMs, sceneIndex) {
    const sceneProgress = clamp(sceneElapsedMs / scene.durationMs, 0, 1);
    drawBackground();
    drawTopBar(
      problem,
      scene.label,
      elapsedMs / state.totalDurationMs,
      sceneProgress,
      sceneIndex + 1,
      state.scenes.length
    );

    switch (scene.type) {
      case "intro":
        renderIntroScene(problem, scene, sceneProgress);
        break;
      case "problem":
        renderProblemScene(scene, sceneProgress);
        break;
      case "example":
        renderExampleScene(scene, sceneProgress);
        break;
      case "intuition":
        renderIntuitionScene(scene, sceneProgress);
        break;
      case "algorithm":
        renderAlgorithmScene(scene, sceneProgress);
        break;
      case "dry-run":
        renderDryRunScene(scene, sceneProgress);
        break;
      case "complexity":
        renderComplexityScene(scene, sceneProgress);
        break;
      default:
        break;
    }

    drawCaptionBar(scene.caption, `${scene.label} • ${sceneIndex + 1} / ${state.scenes.length}`, sceneProgress);
  }

  function renderIntroScene(problem, scene, progress) {
    const entry = sceneEntry(progress);
    const heroX = 58;
    const heroY = 126 + (1 - entry) * 16;
    drawPanel(heroX, heroY, 1164, 468, palette.panelStrong, palette.border, entry);

    drawTinyLabel("LeetCode Problem Walkthrough", heroX + 36, heroY + 48, palette.accentDeep, entry);
    drawLargeTitle(problem.title, heroX + 36, heroY + 96, 600, entry);
    drawWrappedParagraph(
      scene.body,
      heroX + 36,
      heroY + 156,
      590,
      30,
      "400 22px 'Segoe UI'",
      palette.muted,
      entry,
      5
    );

    const badges = [problem.difficulty, problem.category, ...problem.tags.slice(0, 2)];
    let badgeX = heroX + 36;
    badges.forEach((badge, index) => {
      const width = measurePillWidth(badge);
      drawPill(badgeX, heroY + 312, width, 38, badge, index === 0 ? palette.success : palette.navy, entry);
      badgeX += width + 10;
    });

    const flowLabels = ["Problem", "Examples", "Intuition", "Algorithm", "Dry Run", "Complexity"];
    const activeCount = Math.max(1, Math.ceil(progress * flowLabels.length));
    flowLabels.forEach((label, index) => {
      const x = heroX + 36 + index * 182;
      const color = index < activeCount ? palette.accent : "#d6dde6";
      drawPill(x, heroY + 396, 158, 42, label, color, entry);
    });
  }

  function renderProblemScene(scene, progress) {
    const entry = sceneEntry(progress);
    drawPanel(58, 126, 686, 468, palette.panelStrong, palette.border, entry);
    drawPanel(774, 126, 448, 468, palette.panelStrong, palette.border, entry);

    drawTinyLabel("Problem Statement", 90, 166, palette.accentDeep, entry);
    drawSceneTitle(scene.title, 90, 208, entry);
    drawWrappedParagraph(
      scene.body,
      90,
      250,
      620,
      30,
      "400 22px 'Segoe UI'",
      palette.muted,
      entry,
      8
    );

    drawTinyLabel("Constraints", 804, 166, palette.teal, entry);
    drawSceneTitle("What stays fixed", 804, 208, entry);
    drawBulletList(scene.constraints, 804, 256, 372, 32, entry, Math.max(1, Math.ceil(progress * scene.constraints.length)));
  }

  function renderExampleScene(scene, progress) {
    const entry = sceneEntry(progress);
    const example = scene.example;

    drawPanel(58, 126, 1164, 468, palette.panelStrong, palette.border, entry);
    drawTinyLabel(scene.title, 92, 164, palette.accentDeep, entry);
    drawSceneTitle("Input, output, and why it works", 92, 206, entry);

    drawPanel(92, 248, 500, 140, "#fff8ee", palette.border, entry);
    drawTinyLabel("Input", 120, 284, palette.muted, entry);
    drawCodeBubble(example.input, 120, 322, 444, entry);

    drawPanel(92, 412, 500, 140, "#fff8ee", palette.border, entry);
    drawTinyLabel("Output", 120, 448, palette.muted, entry);
    drawCodeBubble(example.output, 120, 486, 444, entry);

    drawPanel(626, 248, 562, 304, "#fff8ee", palette.border, entry);
    drawTinyLabel("Explanation", 654, 284, palette.teal, entry);
    drawWrappedParagraph(
      example.explanation,
      654,
      326,
      506,
      30,
      "400 22px 'Segoe UI'",
      palette.muted,
      entry,
      7
    );
  }

  function renderIntuitionScene(scene, progress) {
    const entry = sceneEntry(progress);
    const visibleItems = Math.max(1, Math.ceil(progress * scene.bullets.length));

    drawPanel(58, 126, 1164, 468, palette.panelStrong, palette.border, entry);
    drawTinyLabel("Intuition", 92, 164, palette.accentDeep, entry);
    drawSceneTitle(scene.title, 92, 206, entry);

    scene.bullets.forEach((bullet, index) => {
      const alpha = index < visibleItems ? entry : entry * 0.16;
      const cardX = 92 + index * 360;
      drawPanel(cardX, 258, 330, 230, "#fff8ee", palette.border, alpha);
      drawStepBadge(cardX + 28, 292, index + 1, alpha);
      drawWrappedParagraph(
        bullet,
        cardX + 28,
        344,
        274,
        28,
        "400 20px 'Segoe UI'",
        palette.muted,
        alpha,
        6
      );
    });
  }

  function renderAlgorithmScene(scene, progress) {
    const entry = sceneEntry(progress);
    const highlightLine = Math.min(
      scene.code.length,
      Math.max(1, Math.ceil(progress * scene.code.length))
    );

    drawPanel(58, 126, 520, 468, palette.panelStrong, palette.border, entry);
    drawPanel(604, 126, 618, 468, palette.panelDark, "rgba(255,255,255,0.08)", entry);

    drawTinyLabel("Algorithm Steps", 92, 164, palette.accentDeep, entry);
    drawSceneTitle(scene.title, 92, 206, entry);
    drawBulletList(
      scene.bullets,
      92,
      252,
      448,
      29,
      entry,
      Math.max(1, Math.ceil(progress * scene.bullets.length))
    );

    drawTinyLabel("Pseudocode", 636, 164, "#b1c4df", entry);
    drawCodeBlock(636, 206, 554, 348, scene.code, highlightLine, entry);
  }

  function renderComplexityScene(scene, progress) {
    const entry = sceneEntry(progress);
    drawPanel(58, 126, 442, 468, palette.panelStrong, palette.border, entry);
    drawPanel(528, 126, 318, 222, "#fff5ef", palette.border, entry);
    drawPanel(874, 126, 348, 222, "#eef9f7", palette.border, entry);
    drawPanel(528, 372, 694, 222, palette.panelStrong, palette.border, entry);

    drawTinyLabel("Complexity", 92, 164, palette.accentDeep, entry);
    drawSceneTitle(scene.title, 92, 206, entry);
    drawWrappedParagraph(
      scene.body,
      92,
      252,
      364,
      30,
      "400 22px 'Segoe UI'",
      palette.muted,
      entry,
      7
    );

    drawMetricCard(556, 156, 262, 164, "Time Complexity", scene.time, palette.accentDeep, entry);
    drawMetricCard(902, 156, 292, 164, "Space Complexity", scene.space, palette.teal, entry);

    drawTinyLabel("Final Takeaways", 556, 410, palette.teal, entry);
    drawBulletList(
      scene.takeaways,
      556,
      448,
      610,
      28,
      entry,
      Math.max(1, Math.ceil(progress * scene.takeaways.length))
    );
  }

  function renderDryRunScene(scene, progress) {
    const entry = sceneEntry(progress);
    drawPanel(58, 126, 448, 468, palette.panelStrong, palette.border, entry);
    drawPanel(532, 126, 690, 468, palette.panelStrong, palette.border, entry);

    drawTinyLabel("Dry Run", 92, 164, palette.accentDeep, entry);
    drawSceneTitle(scene.title, 92, 206, entry);
    drawWrappedParagraph(
      scene.body,
      92,
      246,
      380,
      28,
      "400 20px 'Segoe UI'",
      palette.muted,
      entry,
      6
    );

    drawStatsRow(92, 360, 380, scene.stats, entry);
    drawTinyLabel("Code Focus", 92, 456, palette.teal, entry);
    drawCodeBlock(92, 488, 380, 78, scene.code, scene.focusLine, entry, 5);

    drawVisualState(scene.state, 564, 164, 624, 386, entry, progress);
  }

  function drawVisualState(stepState, x, y, width, height, alpha, progress) {
    drawTinyLabel("State Changes", x, y, palette.teal, alpha);
    let cursorY = y + 28;

    if (stepState.array) {
      drawVisualCard(x, cursorY, width, 126, stepState.array.label, alpha);
      drawArrayTokens(stepState.array.items, x + 18, cursorY + 52, alpha, progress);
      cursorY += 142;
    }

    if (stepState.map) {
      drawVisualCard(x, cursorY, width, 100, stepState.map.label, alpha);
      drawMapEntries(stepState.map.entries, x + 18, cursorY + 50, width - 36, alpha);
      cursorY += 116;
    }

    if (stepState.stack) {
      drawVisualCard(x, cursorY, width, 118, stepState.stack.label, alpha);
      drawStackItems(stepState.stack.items, x + 18, cursorY + 94, alpha);
      cursorY += 134;
    }

    if (stepState.note) {
      drawPanel(x, cursorY, width, height - (cursorY - y), "#f4fbf9", palette.border, alpha);
      drawTinyLabel("Narration", x + 18, cursorY + 34, palette.accentDeep, alpha);
      drawWrappedParagraph(
        stepState.note,
        x + 18,
        cursorY + 66,
        width - 36,
        26,
        "400 18px 'Segoe UI'",
        palette.muted,
        alpha,
        4
      );
    }
  }

  function drawArrayTokens(items, x, y, alpha, progress) {
    items.forEach((item, index) => {
      const boxX = x + index * 96;
      const fill = item.found
        ? "rgba(15, 157, 122, 0.16)"
        : item.active
          ? "rgba(255, 122, 89, 0.18)"
          : item.visited
            ? "rgba(27, 143, 135, 0.12)"
            : "rgba(21, 35, 58, 0.06)";
      const opacity = item.muted ? alpha * 0.45 : alpha;
      const shiftY = item.active ? (1 - sceneEntry(progress)) * -4 : 0;
      drawPanel(boxX, y + shiftY, 82, 62, fill, "rgba(21, 35, 58, 0.08)", opacity, 16);
      drawText(`${index}`, boxX + 12, y + 20 + shiftY, "400 12px 'Segoe UI'", palette.muted, opacity);
      drawText(item.value, boxX + 41, y + 40 + shiftY, "700 20px 'Consolas'", palette.ink, opacity, "center");

      const pointers = item.pointerLabels || [];
      pointers.forEach((pointer, pointerIndex) => {
        drawPill(boxX + 8 + pointerIndex * 38, y + 72 + shiftY, 34, 24, pointer, palette.navy, opacity);
      });
    });
  }

  function drawMapEntries(entries, x, y, width, alpha) {
    if (!entries.length) {
      drawText("Map is empty right now.", x, y + 24, "400 18px 'Segoe UI'", palette.muted, alpha);
      return;
    }

    let cursorX = x;
    let cursorY = y;

    entries.forEach((entry) => {
      const boxWidth = 124;
      if (cursorX + boxWidth > x + width) {
        cursorX = x;
        cursorY += 44;
      }
      drawPanel(
        cursorX,
        cursorY,
        boxWidth,
        34,
        entry.highlight ? "rgba(255, 122, 89, 0.16)" : "rgba(21, 35, 58, 0.06)",
        "rgba(21, 35, 58, 0.08)",
        alpha,
        12
      );
      drawText(`${entry.key} -> ${entry.value}`, cursorX + 14, cursorY + 22, "600 15px 'Consolas'", palette.ink, alpha);
      cursorX += boxWidth + 10;
    });
  }

  function drawStackItems(items, x, baseY, alpha) {
    if (!items.length) {
      drawText("Stack is empty.", x, baseY - 24, "400 18px 'Segoe UI'", palette.muted, alpha);
      return;
    }

    const reversed = [...items].reverse();
    reversed.forEach((item, index) => {
      const boxY = baseY - index * 42;
      drawPanel(
        x,
        boxY - 32,
        84,
        32,
        item.active ? "rgba(27, 143, 135, 0.18)" : "rgba(21, 35, 58, 0.08)",
        "rgba(21, 35, 58, 0.08)",
        alpha,
        12
      );
      drawText(item.value, x + 42, boxY - 12, "700 18px 'Consolas'", palette.ink, alpha, "center");
    });
  }

  function drawStatsRow(x, y, width, stats, alpha) {
    const gap = 10;
    const cardWidth = Math.floor((width - gap * (stats.length - 1)) / stats.length);
    stats.forEach((stat, index) => {
      const cardX = x + index * (cardWidth + gap);
      drawPanel(cardX, y, cardWidth, 74, "#fff8ee", palette.border, alpha);
      drawText(stat.label, cardX + 12, y + 24, "400 12px 'Segoe UI'", palette.muted, alpha);
      drawText(stat.value, cardX + 12, y + 52, "700 22px 'Segoe UI'", palette.ink, alpha);
    });
  }

  function drawCodeBlock(x, y, width, height, lines, highlightLine, alpha, maxLines) {
    drawPanel(x, y, width, height, palette.panelDark, "rgba(255,255,255,0.08)", alpha, 20);
    const visibleLines = maxLines ? lines.slice(0, maxLines) : lines;
    visibleLines.forEach((line, index) => {
      const lineY = y + 28 + index * 24;
      if (highlightLine === index + 1) {
        drawPanel(x + 16, lineY - 16, width - 32, 28, "rgba(255, 122, 89, 0.18)", "rgba(255,255,255,0)", alpha, 10);
      }
      drawText(`${index + 1}`, x + 24, lineY, "400 13px 'Consolas'", palette.codeMuted, alpha);
      drawText(line, x + 56, lineY, "400 14px 'Consolas'", palette.white, alpha);
    });
  }

  function drawMetricCard(x, y, width, height, label, value, accentColor, alpha) {
    drawTinyLabel(label, x + 28, y + 40, accentColor, alpha);
    drawText(value, x + 28, y + 116, "700 54px 'Segoe UI'", palette.ink, alpha);
  }

  function drawVisualCard(x, y, width, height, title, alpha) {
    drawPanel(x, y, width, height, "#fff8ee", palette.border, alpha);
    drawTinyLabel(title, x + 18, y + 28, palette.muted, alpha);
  }

  function drawTopBar(problem, sceneLabel, progress, sceneProgress, sceneIndex, sceneCount) {
    drawPanel(36, 26, 1208, 80, palette.panel, palette.border, 1, 22);
    drawText("Walkthrough Video", 64, 60, "700 18px 'Segoe UI'", palette.accentDeep, 1);
    drawText(problem.title, 64, 88, "700 28px 'Segoe UI'", palette.ink, 1);
    drawText(sceneLabel, 1030, 60, "700 18px 'Segoe UI'", palette.navy, 1, "right");
    drawText(`${sceneIndex}/${sceneCount}`, 1030, 88, "400 16px 'Segoe UI'", palette.muted, 1, "right");
    drawText(problem.category, 1170, 88, "600 16px 'Segoe UI'", palette.teal, 1, "right");

    const barWidth = 264;
    drawPanel(954, 52, barWidth, 12, "rgba(21, 35, 58, 0.08)", "rgba(255,255,255,0)", 1, 999);
    drawPanel(
      954,
      52,
      barWidth * clamp(progress, 0, 1),
      12,
      `rgba(255, 122, 89, ${0.7 + 0.3 * sceneEntry(sceneProgress)})`,
      "rgba(255,255,255,0)",
      1,
      999
    );
  }

  function drawCaptionBar(primaryText, secondaryText, alpha) {
    drawPanel(58, 616, 1164, 74, "rgba(25, 44, 70, 0.96)", "rgba(255,255,255,0.06)", alpha, 22);
    drawText(primaryText, 90, 650, "600 20px 'Segoe UI'", palette.white, alpha);
    drawText(secondaryText, 90, 676, "400 14px 'Segoe UI'", "rgba(255,255,255,0.74)", alpha);
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, palette.bgTop);
    gradient.addColorStop(1, palette.bgBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawCircle(148, 112, 150, "rgba(255, 122, 89, 0.10)");
    drawCircle(1112, 100, 170, "rgba(27, 143, 135, 0.10)");
    drawCircle(1184, 620, 220, "rgba(242, 184, 75, 0.12)");
  }

  function drawCircle(x, y, radius, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPanel(x, y, width, height, fill, stroke, alpha, radius) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    roundedRectPath(x, y, width, height, radius || 18);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPill(x, y, width, height, label, fill, alpha) {
    drawPanel(x, y, width, height, fill, "rgba(255,255,255,0)", alpha, 999);
    drawText(label, x + width / 2, y + height / 2 + 5, "700 14px 'Segoe UI'", palette.white, alpha, "center");
  }

  function drawCodeBubble(text, x, y, width, alpha) {
    drawPanel(x, y - 28, width, 56, "rgba(21, 35, 58, 0.06)", "rgba(255,255,255,0)", alpha, 16);
    drawText(text, x + 16, y + 6, "600 18px 'Consolas'", palette.ink, alpha);
  }

  function drawSceneTitle(text, x, y, alpha) {
    drawText(text, x, y, "700 32px 'Segoe UI'", palette.ink, alpha);
  }

  function drawLargeTitle(text, x, y, width, alpha) {
    const lines = wrapText(text, "700 56px 'Segoe UI'", width);
    lines.forEach((line, index) => {
      drawText(line, x, y + index * 60, "700 56px 'Segoe UI'", palette.ink, alpha);
    });
  }

  function drawTinyLabel(text, x, y, color, alpha) {
    drawText(text.toUpperCase(), x, y, "700 13px 'Segoe UI'", color, alpha);
  }

  function drawStepBadge(x, y, number, alpha) {
    drawPanel(x, y, 42, 42, "rgba(27, 143, 135, 0.14)", "rgba(255,255,255,0)", alpha, 16);
    drawText(`${number}`, x + 21, y + 28, "700 18px 'Segoe UI'", palette.teal, alpha, "center");
  }

  function drawText(text, x, y, font, color, alpha, align) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawWrappedParagraph(text, x, y, width, lineHeight, font, color, alpha, maxLines) {
    const lines = wrapText(text, font, width);
    const visibleLines = maxLines ? lines.slice(0, maxLines) : lines;
    visibleLines.forEach((line, index) => {
      const isLastLine = maxLines && index === visibleLines.length - 1 && lines.length > visibleLines.length;
      drawText(
        isLastLine ? `${line.replace(/[.,;:!?-]*$/, "")}...` : line,
        x,
        y + index * lineHeight,
        font,
        color,
        alpha
      );
    });
  }

  function drawBulletList(items, x, y, width, lineHeight, alpha, visibleCount) {
    items.forEach((item, index) => {
      const itemAlpha = index < visibleCount ? alpha : alpha * 0.14;
      drawText("•", x, y + index * (lineHeight + 26), "700 24px 'Segoe UI'", palette.accentDeep, itemAlpha);
      drawWrappedParagraph(
        item,
        x + 20,
        y + index * (lineHeight + 26),
        width,
        lineHeight,
        "400 19px 'Segoe UI'",
        palette.muted,
        itemAlpha,
        2
      );
    });
  }

  function wrapText(text, font, maxWidth) {
    ctx.save();
    ctx.font = font;

    const paragraphs = String(text).split("\n");
    const lines = [];

    paragraphs.forEach((paragraph) => {
      const words = paragraph.split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push("");
        return;
      }

      let currentLine = "";
      words.forEach((word) => {
        const nextLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(nextLine).width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = nextLine;
        }
      });

      if (currentLine) {
        lines.push(currentLine);
      }
    });

    ctx.restore();
    return lines;
  }

  function roundedRectPath(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function measurePillWidth(label) {
    ctx.save();
    ctx.font = "700 14px 'Segoe UI'";
    const width = Math.ceil(ctx.measureText(label).width) + 28;
    ctx.restore();
    return Math.max(86, width);
  }

  function sceneEntry(progress) {
    const fadeIn = easeOutCubic(clamp(progress / 0.18, 0, 1));
    const fadeOut = easeOutCubic(clamp((1 - progress) / 0.14, 0, 1));
    return Math.min(fadeIn, fadeOut);
  }

  function easeOutCubic(value) {
    return 1 - Math.pow(1 - value, 3);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function formatDuration(milliseconds) {
    const totalSeconds = Math.round(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  function slugify(value) {
    return String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
})();

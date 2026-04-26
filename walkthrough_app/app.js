const sections = [
  {
    id: "problem",
    label: "Problem",
    summary: "Frame the task, inputs, and constraints before the solution starts moving.",
  },
  {
    id: "examples",
    label: "Examples",
    summary: "Anchor the problem with concrete inputs, outputs, and plain-language explanations.",
  },
  {
    id: "intuition",
    label: "Intuition",
    summary: "Explain the leap from brute force to the key insight behind the efficient approach.",
  },
  {
    id: "algorithm",
    label: "Algorithm",
    summary: "Break the solution into a small checklist and align it with readable pseudocode.",
  },
  {
    id: "dry-run",
    label: "Dry Run",
    summary: "Animate the internal state so viewers can watch the data structure evolve step by step.",
  },
  {
    id: "complexity",
    label: "Complexity",
    summary: "Close with the big-O cost and the reason the strategy earns it.",
  },
];

const state = {
  problemIndex: 0,
  sectionIndex: 0,
  dryRunStepIndex: 0,
  autoplayHandle: null,
};

const elements = {
  problemSelect: document.getElementById("problem-select"),
  prevSection: document.getElementById("prev-section"),
  nextSection: document.getElementById("next-section"),
  sectionLabel: document.getElementById("section-label"),
  sceneCount: document.getElementById("scene-count"),
  meterFill: document.getElementById("meter-fill"),
  problemMeta: document.getElementById("problem-meta"),
  sectionTabs: document.getElementById("section-tabs"),
  sceneHost: document.getElementById("scene-host"),
  sidebarTitle: document.getElementById("sidebar-title"),
  sidebarText: document.getElementById("sidebar-text"),
  sidebarScenes: document.getElementById("sidebar-scenes"),
  sidebarSteps: document.getElementById("sidebar-steps"),
  sidebarFrames: document.getElementById("sidebar-frames"),
  sidebarComplexity: document.getElementById("sidebar-complexity"),
  stepIndicator: document.getElementById("step-indicator"),
  stepCaption: document.getElementById("step-caption"),
  prevStep: document.getElementById("prev-step"),
  togglePlay: document.getElementById("toggle-play"),
  nextStep: document.getElementById("next-step"),
};

function currentProblem() {
  return window.problemWalkthroughs[state.problemIndex];
}

function currentSection() {
  return sections[state.sectionIndex];
}

function currentDryRun() {
  return currentProblem().dryRun;
}

function currentDryRunStep() {
  return currentDryRun().steps[state.dryRunStepIndex];
}

function initialize() {
  populateProblemPicker();
  bindEvents();
  render();
}

function populateProblemPicker() {
  elements.problemSelect.innerHTML = window.problemWalkthroughs
    .map(
      (problem, index) =>
        `<option value="${index}">${escapeHtml(problem.title)} - ${escapeHtml(problem.category)}</option>`
    )
    .join("");
}

function bindEvents() {
  elements.problemSelect.addEventListener("change", (event) => {
    stopAutoplay();
    state.problemIndex = Number(event.target.value);
    state.sectionIndex = 0;
    state.dryRunStepIndex = 0;
    render();
  });

  elements.prevSection.addEventListener("click", () => {
    stopAutoplay();
    if (state.sectionIndex > 0) {
      state.sectionIndex -= 1;
      render();
    }
  });

  elements.nextSection.addEventListener("click", () => {
    stopAutoplay();
    if (state.sectionIndex < sections.length - 1) {
      state.sectionIndex += 1;
      render();
    }
  });

  elements.prevStep.addEventListener("click", () => {
    stopAutoplay();
    stepDryRun(-1);
  });

  elements.nextStep.addEventListener("click", () => {
    stopAutoplay();
    stepDryRun(1);
  });

  elements.togglePlay.addEventListener("click", () => {
    if (currentSection().id !== "dry-run") {
      return;
    }
    if (state.autoplayHandle) {
      stopAutoplay();
      renderSidebar();
      return;
    }
    startAutoplay();
    renderSidebar();
  });

  elements.sectionTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-section-index]");
    if (!button) {
      return;
    }
    stopAutoplay();
    state.sectionIndex = Number(button.dataset.sectionIndex);
    render();
  });

  elements.sceneHost.addEventListener("click", (event) => {
    const stepButton = event.target.closest("[data-step-index]");
    if (!stepButton) {
      return;
    }
    stopAutoplay();
    state.dryRunStepIndex = Number(stepButton.dataset.stepIndex);
    render();
  });
}

function stepDryRun(direction) {
  if (currentSection().id !== "dry-run") {
    return;
  }
  const totalSteps = currentDryRun().steps.length;
  state.dryRunStepIndex = Math.max(0, Math.min(totalSteps - 1, state.dryRunStepIndex + direction));
  render();
}

function startAutoplay() {
  stopAutoplay();
  state.autoplayHandle = window.setInterval(() => {
    const totalSteps = currentDryRun().steps.length;
    if (state.dryRunStepIndex >= totalSteps - 1) {
      stopAutoplay();
      renderSidebar();
      return;
    }
    state.dryRunStepIndex += 1;
    render();
  }, 2300);
}

function stopAutoplay() {
  if (state.autoplayHandle) {
    window.clearInterval(state.autoplayHandle);
    state.autoplayHandle = null;
  }
}

function render() {
  renderHeader();
  renderTabs();
  renderScene();
  renderSidebar();
}

function renderHeader() {
  const problem = currentProblem();
  const section = currentSection();
  const progress = ((state.sectionIndex + 1) / sections.length) * 100;
  const catalogNote = problem.catalogOnly
    ? `
      <div class="catalog-note">
        Imported from the attached PDF catalog. This entry currently contains scaffold content because the PDF only provided the title and pattern category.
      </div>
    `
    : "";

  elements.problemSelect.value = String(state.problemIndex);
  elements.sectionLabel.textContent = section.label;
  elements.sceneCount.textContent = `${state.sectionIndex + 1} / ${sections.length}`;
  elements.meterFill.style.width = `${progress}%`;
  elements.problemMeta.innerHTML = `
    <div>
      <p class="eyebrow subtle">Selected Problem</p>
      <h2>${escapeHtml(problem.title)}</h2>
      <p class="meta-copy">${escapeHtml(problem.statement)}</p>
    </div>
    <div class="badge-row">
      <span class="badge difficulty ${badgeClass(problem.difficulty)}">${escapeHtml(problem.difficulty)}</span>
      <span class="badge category">${escapeHtml(problem.category)}</span>
      ${problem.tags.map((tag) => `<span class="badge muted">${escapeHtml(tag)}</span>`).join("")}
    </div>
    ${catalogNote}
  `;

  elements.prevSection.disabled = state.sectionIndex === 0;
  elements.nextSection.disabled = state.sectionIndex === sections.length - 1;
}

function renderTabs() {
  elements.sectionTabs.innerHTML = sections
    .map(
      (section, index) => `
        <button
          type="button"
          class="tab-chip ${index === state.sectionIndex ? "is-active" : ""}"
          data-section-index="${index}"
          role="tab"
          aria-selected="${index === state.sectionIndex}"
        >
          ${escapeHtml(section.label)}
        </button>
      `
    )
    .join("");
}

function renderScene() {
  const sectionId = currentSection().id;
  const problem = currentProblem();
  const sceneMarkup = renderSceneBySection(problem, sectionId);

  elements.sceneHost.innerHTML = `<article class="scene-frame">${sceneMarkup}</article>`;
}

function renderSceneBySection(problem, sectionId) {
  switch (sectionId) {
    case "problem":
      return renderProblemScene(problem);
    case "examples":
      return renderExamplesScene(problem);
    case "intuition":
      return renderIntuitionScene(problem);
    case "algorithm":
      return renderAlgorithmScene(problem);
    case "dry-run":
      return renderDryRunScene(problem);
    case "complexity":
      return renderComplexityScene(problem);
    default:
      return "";
  }
}

function renderProblemScene(problem) {
  return `
    <section class="scene-grid scene-grid-problem">
      <div class="scene-panel hero-panel">
        <p class="scene-tag">Problem Statement</p>
        <h3>${escapeHtml(problem.title)}</h3>
        <p class="lead-paragraph">${escapeHtml(problem.statement)}</p>
        <div class="quote-card">
          <span class="quote-label">Core insight</span>
          <p>${escapeHtml(problem.hook)}</p>
        </div>
      </div>

      <div class="scene-panel">
        <p class="scene-tag">Constraints</p>
        <div class="stacked-list">
          ${problem.constraints
            .map(
              (constraint) => `
                <div class="list-card">
                  <strong>Constraint</strong>
                  <span>${escapeHtml(constraint)}</span>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}

function renderExamplesScene(problem) {
  return `
    <section class="examples-grid">
      ${problem.examples
        .map(
          (example, index) => `
            <article class="example-card">
              <div class="example-head">
                <span class="example-index">Example ${index + 1}</span>
                <span class="badge muted">Input / Output</span>
              </div>
              <div class="io-pair">
                <label>Input</label>
                <code>${escapeHtml(example.input)}</code>
              </div>
              <div class="io-pair">
                <label>Output</label>
                <code>${escapeHtml(example.output)}</code>
              </div>
              <p class="example-explanation">${escapeHtml(example.explanation)}</p>
            </article>
          `
        )
        .join("")}
    </section>
  `;
}

function renderIntuitionScene(problem) {
  return `
    <section class="intuition-layout">
      <div class="quote-card highlight">
        <span class="quote-label">Algorithm intuition</span>
        <p>${escapeHtml(problem.hook)}</p>
      </div>

      <div class="intuition-grid">
        ${problem.intuition
          .map(
            (idea, index) => `
              <article class="idea-card">
                <span class="idea-count">0${index + 1}</span>
                <p>${escapeHtml(idea)}</p>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderAlgorithmScene(problem) {
  return `
    <section class="algorithm-layout">
      <div class="scene-panel">
        <p class="scene-tag">Step-by-step plan</p>
        <div class="stacked-list">
          ${problem.algorithm
            .map(
              (step, index) => `
                <div class="list-card">
                  <strong>Step ${index + 1}</strong>
                  <span>${escapeHtml(step)}</span>
                </div>
              `
            )
            .join("")}
        </div>
      </div>

      <div class="scene-panel code-panel">
        <p class="scene-tag">Pseudocode</p>
        ${renderCode(problem.pseudocode)}
      </div>
    </section>
  `;
}

function renderDryRunScene(problem) {
  const dryRun = problem.dryRun;
  const activeStep = currentDryRunStep();

  return `
    <section class="dry-run-layout">
      <div class="dry-run-top">
        <div>
          <p class="scene-tag">Dry Run</p>
          <h3>${escapeHtml(dryRun.label)}</h3>
          <p class="lead-paragraph">${escapeHtml(activeStep.detail)}</p>
        </div>
        <div class="mini-progress">
          <span>Frame ${state.dryRunStepIndex + 1} / ${dryRun.steps.length}</span>
        </div>
      </div>

      <div class="step-rail">
        ${dryRun.steps
          .map(
            (step, index) => `
              <button
                type="button"
                class="step-chip ${index === state.dryRunStepIndex ? "is-active" : ""}"
                data-step-index="${index}"
              >
                <span>0${index + 1}</span>
                <strong>${escapeHtml(step.title)}</strong>
              </button>
            `
          )
          .join("")}
      </div>

      <div class="dry-run-body">
        <div class="scene-panel code-panel">
          <p class="scene-tag">Pseudocode focus</p>
          ${renderCode(problem.pseudocode, activeStep.focusLine)}
        </div>

        <div class="scene-panel">
          <p class="scene-tag">State changes</p>
          <div class="stats-strip">
            ${activeStep.stats
              .map(
                (stat) => `
                  <div class="stat-card">
                    <span>${escapeHtml(stat.label)}</span>
                    <strong>${escapeHtml(stat.value)}</strong>
                  </div>
                `
              )
              .join("")}
          </div>

          <div class="visual-stack">
            ${renderVisuals(activeStep.state)}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderComplexityScene(problem) {
  return `
    <section class="complexity-layout">
      <div class="complexity-hero">
        <p class="scene-tag">Complexity Snapshot</p>
        <h3>Why this approach scales</h3>
        <p class="lead-paragraph">${escapeHtml(problem.complexity.explanation)}</p>
      </div>

      <div class="complexity-grid">
        <article class="complexity-card time">
          <span>Time Complexity</span>
          <strong>${escapeHtml(problem.complexity.time)}</strong>
        </article>
        <article class="complexity-card space">
          <span>Space Complexity</span>
          <strong>${escapeHtml(problem.complexity.space)}</strong>
        </article>
      </div>

      <div class="scene-panel">
        <p class="scene-tag">Final checklist</p>
        <div class="stacked-list">
          ${problem.algorithm
            .slice(0, 3)
            .map(
              (step, index) => `
                <div class="list-card">
                  <strong>Takeaway ${index + 1}</strong>
                  <span>${escapeHtml(step)}</span>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}

function renderCode(lines, highlightedLine) {
  return `
    <pre class="code-block"><code>${lines
      .map(
        (line, index) => `
          <span class="code-line ${highlightedLine === index + 1 ? "is-focused" : ""}">
            <span class="code-number">${index + 1}</span>
            <span class="code-text">${escapeHtml(line)}</span>
          </span>
        `
      )
      .join("")}</code></pre>
  `;
}

function renderVisuals(stepState) {
  return `
    ${stepState.array ? renderArrayVisual(stepState.array) : ""}
    ${stepState.map ? renderMapVisual(stepState.map) : ""}
    ${stepState.stack ? renderStackVisual(stepState.stack) : ""}
    ${stepState.note ? `<div class="note-card">${escapeHtml(stepState.note)}</div>` : ""}
  `;
}

function renderArrayVisual(array) {
  return `
    <section class="visual-card">
      <header>
        <span>${escapeHtml(array.label)}</span>
      </header>
      <div class="token-row">
        ${array.items
          .map(
            (item, index) => `
              <div class="token ${tokenClasses(item)}">
                <span class="token-index">${index}</span>
                <span class="token-value">${escapeHtml(item.value)}</span>
                <div class="pointer-row">
                  ${(item.pointerLabels || [])
                    .map((pointer) => `<span class="pointer-pill">${escapeHtml(pointer)}</span>`)
                    .join("")}
                </div>
              </div>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderMapVisual(map) {
  const hasEntries = map.entries.length > 0;
  return `
    <section class="visual-card">
      <header>
        <span>${escapeHtml(map.label)}</span>
      </header>
      ${
        hasEntries
          ? `<div class="map-grid">
              ${map.entries
                .map(
                  (entry) => `
                    <div class="map-entry ${entry.highlight ? "is-highlighted" : ""}">
                      <span class="map-key">${escapeHtml(entry.key)}</span>
                      <span class="map-arrow">-></span>
                      <span class="map-value">${escapeHtml(entry.value)}</span>
                    </div>
                  `
                )
                .join("")}
            </div>`
          : `<div class="empty-state">Map is empty right now.</div>`
      }
    </section>
  `;
}

function renderStackVisual(stack) {
  const reversedItems = [...stack.items].reverse();
  return `
    <section class="visual-card">
      <header>
        <span>${escapeHtml(stack.label)}</span>
      </header>
      ${
        reversedItems.length
          ? `<div class="stack-visual">
              ${reversedItems
                .map(
                  (item) => `
                    <div class="stack-item ${item.active ? "is-active" : ""}">
                      ${escapeHtml(item.value)}
                    </div>
                  `
                )
                .join("")}
            </div>`
          : `<div class="empty-state">Stack is empty.</div>`
      }
    </section>
  `;
}

function renderSidebar() {
  const problem = currentProblem();
  const section = currentSection();
  const dryRun = currentDryRun();
  const isDryRun = section.id === "dry-run";
  const activeStep = currentDryRunStep();

  elements.sidebarTitle.textContent = `${section.label} Lens`;
  elements.sidebarText.textContent = problem.catalogOnly
    ? "This problem was imported from the PDF catalog. The current scenes are editable scaffolding until you replace the placeholders with full problem details."
    : section.summary;
  elements.sidebarScenes.textContent = String(sections.length);
  elements.sidebarSteps.textContent = String(problem.algorithm.length);
  elements.sidebarFrames.textContent = String(dryRun.steps.length);
  elements.sidebarComplexity.textContent = problem.complexity.time;

  if (isDryRun) {
    elements.stepIndicator.textContent = `Step ${state.dryRunStepIndex + 1} of ${dryRun.steps.length}`;
    elements.stepCaption.textContent = activeStep.detail;
  } else {
    elements.stepIndicator.textContent = "Ready";
    elements.stepCaption.textContent = "Jump to the Dry Run scene to animate internal state changes.";
  }

  elements.prevStep.disabled = !isDryRun || state.dryRunStepIndex === 0;
  elements.nextStep.disabled =
    !isDryRun || state.dryRunStepIndex === dryRun.steps.length - 1;
  elements.togglePlay.disabled = !isDryRun;
  elements.togglePlay.textContent = state.autoplayHandle ? "Pause" : "Play";
}

function badgeClass(difficulty) {
  return difficulty.toLowerCase().replace(/\s+/g, "-");
}

function tokenClasses(item) {
  return [
    item.active ? "is-active" : "",
    item.found ? "is-found" : "",
    item.muted ? "is-muted" : "",
    item.visited ? "is-visited" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

initialize();

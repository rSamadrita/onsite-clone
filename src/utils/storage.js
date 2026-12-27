const PROJECTS_KEY = "onsite_projects";
const LEGACY_STATE = "onsite_app_state";
const WORKSPACE_PREFIX = "onsite_workspace_v2:";
const PERSISTED_SLICES = [
  "projects",
  "parties",
  "transactions",
  "attendance",
  "tasks",
  "materials",
  "workspace",
];

export const loadProjects = () => {
  try {
    const list = JSON.parse(localStorage.getItem(PROJECTS_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

// Retained for older, unused components. New data is saved by workspace.
export const saveProjects = (projects) => {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    /* unavailable storage */
  }
};

export function loadState(accountId) {
  if (!accountId) return undefined;
  try {
    const raw = localStorage.getItem(WORKSPACE_PREFIX + accountId);
    // Preserve the legacy unscoped workspace for the demo account only.
    const saved = JSON.parse(
      raw ||
        (accountId === "demo" ? localStorage.getItem(LEGACY_STATE) : null) ||
        "{}",
    );
    const partial = {};
    for (const key of PERSISTED_SLICES) {
      const slice = saved[key];
      if (slice && typeof slice === "object" && !Array.isArray(slice))
        partial[key] = slice;
    }
    if (partial.projects && !Array.isArray(partial.projects.projects))
      delete partial.projects;
    if (partial.parties && !Array.isArray(partial.parties.parties))
      delete partial.parties;
    for (const key of [
      "transactions",
      "attendance",
      "tasks",
      "materials",
      "workspace",
    ]) {
      const slice = partial[key];
      if (
        slice &&
        (!slice.byProject ||
          typeof slice.byProject !== "object" ||
          Array.isArray(slice.byProject))
      )
        delete partial[key];
    }
    if (
      partial.materials &&
      (!partial.materials.movements ||
        typeof partial.materials.movements !== "object" ||
        Array.isArray(partial.materials.movements))
    )
      delete partial.materials.movements;
    if (partial.workspace) {
      for (const key of ["team", "feedback"])
        if (!Array.isArray(partial.workspace[key]))
          delete partial.workspace[key];
    }
    if (!partial.projects && accountId === "demo")
      partial.projects = { currentProject: null, projects: loadProjects() };
    return partial;
  } catch {
    return undefined;
  }
}

export function saveState(state, accountId) {
  if (!accountId) return;
  const partial = Object.fromEntries(
    PERSISTED_SLICES.map((key) => [key, state[key]]),
  );
  localStorage.setItem(WORKSPACE_PREFIX + accountId, JSON.stringify(partial));
}

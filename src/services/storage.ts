import { createInitialWorkspace, FULL_ADDER_IC, HALF_ADDER_IC } from '../presets/demoCircuits';
import { ICDefinition, SavedProject } from '../types/circuit';

const WORKSPACE_KEY = 'logicflow_active_workspace_v1';
const PROJECTS_KEY = 'logicflow_saved_projects_v1';
const CUSTOM_ICS_KEY = 'logicflow_custom_ics_v1';

export function loadActiveWorkspace(): SavedProject {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return createInitialWorkspace();
    const parsed = JSON.parse(raw) as SavedProject;
    if (!parsed || !Array.isArray(parsed.graph?.nodes) || !Array.isArray(parsed.graph?.wires)) {
      return createInitialWorkspace();
    }
    return parsed;
  } catch {
    return createInitialWorkspace();
  }
}

export function saveActiveWorkspace(project: SavedProject): void {
  try {
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadCustomICLibrary(): ICDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ICS_KEY);
    if (!raw) return [HALF_ADDER_IC, FULL_ADDER_IC];
    const parsed = JSON.parse(raw) as ICDefinition[];
    if (!Array.isArray(parsed)) return [HALF_ADDER_IC, FULL_ADDER_IC];
    const ids = new Set(parsed.map((i) => i.id));
    const merged = [...parsed];
    if (!ids.has(HALF_ADDER_IC.id)) merged.unshift(HALF_ADDER_IC);
    if (!ids.has(FULL_ADDER_IC.id)) merged.splice(1, 0, FULL_ADDER_IC);
    return merged;
  } catch {
    return [HALF_ADDER_IC, FULL_ADDER_IC];
  }
}

export function saveCustomICLibrary(ics: ICDefinition[]): void {
  try {
    localStorage.setItem(CUSTOM_ICS_KEY, JSON.stringify(ics));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedProject[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectToList(project: SavedProject): SavedProject[] {
  const existing = loadSavedProjects();
  const idx = existing.findIndex((p) => p.id === project.id);
  const updatedRecord: SavedProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  let next: SavedProject[];
  if (idx >= 0) {
    next = [...existing];
    next[idx] = updatedRecord;
  } else {
    next = [updatedRecord, ...existing];
  }
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function deleteProjectFromList(projectId: string): SavedProject[] {
  const next = loadSavedProjects().filter((p) => p.id !== projectId);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export interface ExportBundle {
  format: 'logicflow-studio-v1';
  exportedAt: string;
  project: SavedProject;
}

export function exportProjectJson(project: SavedProject): void {
  const bundle: ExportBundle = {
    format: 'logicflow-studio-v1',
    exportedAt: new Date().toISOString(),
    project,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName =
    project.name
      .trim()
      .replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]+/g, '_')
      .slice(0, 48) || 'circuit';
  a.href = url;
  a.download = `${safeName}.logic.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedProjectJson(rawText: string): SavedProject {
  const parsed = JSON.parse(rawText);
  const candidate: SavedProject =
    parsed?.format === 'logicflow-studio-v1' && parsed.project
      ? parsed.project
      : parsed;

  if (
    !candidate ||
    !candidate.graph ||
    !Array.isArray(candidate.graph.nodes) ||
    !Array.isArray(candidate.graph.wires)
  ) {
    throw new Error('Некорректный формат JSON-файла схемы');
  }

  return {
    id: candidate.id || `proj_${Date.now().toString(36)}`,
    name: candidate.name || 'Импортированная схема',
    description: candidate.description,
    updatedAt: new Date().toISOString(),
    graph: candidate.graph,
    customICs: Array.isArray(candidate.customICs) ? candidate.customICs : [],
  };
}

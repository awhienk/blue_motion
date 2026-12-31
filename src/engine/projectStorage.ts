import { createStarterProject } from '../data/presets';
import type { Project } from '../data/types';

const DB_NAME = 'birumotion_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects_v2';
const RECORD_KEY = 'all_projects';
const LEGACY_LS_KEY = 'birumotion_projects_v1';

interface ProjectsRecord {
  key: string;
  projects: Project[];
  updatedAt: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
  });
}

function readLegacyLocalStorage(): Project[] | null {
  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Project[];
  } catch {
    // ignore corrupt legacy storage
  }
  return null;
}

function saveLightweightLocalStorage(projects: Project[]) {
  try {
    localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(projects));
  } catch {
    try {
      const lightweight = projects.map((p) => ({
        ...p,
        audio: {
          ...p.audio,
          audioDataUrl:
            p.audio.audioDataUrl && p.audio.audioDataUrl.length > 400_000
              ? null
              : p.audio.audioDataUrl,
          bgmDataUrl:
            p.audio.bgmDataUrl && p.audio.bgmDataUrl.length > 400_000
              ? null
              : p.audio.bgmDataUrl,
        },
      }));
      localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(lightweight));
    } catch {
      // Storage completely full — keep in memory
    }
  }
}

/**
 * Loads all projects from IndexedDB (supports full voiceover, BGM & high-res photos
 * without the 5MB localStorage ceiling). Automatically migrates legacy `localStorage` data.
 */
export async function loadAllProjectsFromStorage(): Promise<Project[]> {
  try {
    const db = await openDatabase();
    const record = await new Promise<ProjectsRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as ProjectsRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (record && Array.isArray(record.projects)) {
      return record.projects;
    }

    const legacy = readLegacyLocalStorage();
    if (legacy !== null) {
      await saveAllProjectsToStorage(legacy);
      try {
        localStorage.removeItem(LEGACY_LS_KEY);
      } catch {
        // ignore
      }
      return legacy;
    }

    const starter = [createStarterProject()];
    await saveAllProjectsToStorage(starter);
    return starter;
  } catch {
    const legacy = readLegacyLocalStorage();
    if (legacy !== null) return legacy;
    return [createStarterProject()];
  }
}

/**
 * Persists full project payloads (including base64 audio/BGM & images) to IndexedDB,
 * falling back cleanly to localStorage only if IndexedDB fails.
 */
export async function saveAllProjectsToStorage(projects: Project[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const payload: ProjectsRecord = {
        key: RECORD_KEY,
        projects,
        updatedAt: Date.now(),
      };
      const req = store.put(payload);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    saveLightweightLocalStorage(projects);
  }
}

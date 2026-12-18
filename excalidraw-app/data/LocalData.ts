/**
 * This file deals with saving data state (appState, elements, images, ...)
 * locally to the browser.
 *
 * Notes:
 *
 * - DataState refers to full state of the app: appState, elements, images,
 *   though some state is saved separately (collab username, library) for one
 *   reason or another. We also save different data to different storage
 *   (localStorage, indexedDB).
 */

import {
  clearAppStateForLocalStorage,
  getDefaultAppState,
} from "@excalidraw/excalidraw/appState";
import {
  CANVAS_SEARCH_TAB,
  DEFAULT_SIDEBAR,
  debounce,
} from "@excalidraw/common";
import {
  createStore,
  entries,
  del,
  getMany,
  set,
  setMany,
  get,
} from "idb-keyval";

import { getNonDeletedElements } from "@excalidraw/element";

import type { LibraryPersistedData } from "@excalidraw/excalidraw/data/library";
import type { ImportedDataState } from "@excalidraw/excalidraw/data/types";
import type { ExcalidrawElement, FileId } from "@excalidraw/element/types";
import type {
  AppState,
  BinaryFileData,
  BinaryFiles,
} from "@excalidraw/excalidraw/types";
import type { MaybePromise } from "@excalidraw/common/utility-types";

import { appJotaiStore, atom } from "../app-jotai";
import { SAVE_TO_LOCAL_STORAGE_TIMEOUT, STORAGE_KEYS } from "../app_constants";

import { FileManager } from "./FileManager";
import { FileStatusStore } from "./fileStatusStore";
import { Locker } from "./Locker";
import { importFromLocalStorage } from "./localStorage";
import { updateBrowserStateVersion } from "./tabSync";

const filesStore = createStore("files-db", "files-store");
const sceneStore = createStore(`${STORAGE_KEYS.IDB_SCENE}-db`, "scene-store");

const SCENE_IDB_KEYS = {
  ELEMENTS: "elements",
  APP_STATE: "appState",
} as const;

const LEGACY_PRESENTER_SNAPSHOT_KEY = "excalideck-presenter-snapshot-v1";

const hasIndexedDB = () =>
  typeof indexedDB !== "undefined" && indexedDB !== null;

export const localStorageQuotaExceededAtom = atom(false);

/**
 * Fast, allocation-light structural signature for non-deleted scene elements.
 * Used to skip redundant disk/IndexedDB writes when `onChange` fires for
 * pointer moves, hover states, or identical re-renders.
 */
export const computeElementsSignature = (
  elements: readonly ExcalidrawElement[],
): string => {
  let count = 0;
  let versionSum = 0;
  let nonceXor = 0;
  let hash = 2166136261;
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (el.isDeleted) {
      continue;
    }
    count++;
    versionSum += el.version;
    nonceXor ^= el.versionNonce;
    // Mix element id + frameId + version + versionNonce into 32-bit FNV-1a
    const id = el.id;
    for (let j = 0; j < id.length; j++) {
      hash ^= id.charCodeAt(j);
      hash = Math.imul(hash, 16777619);
    }
    hash ^= el.version;
    hash = Math.imul(hash, 16777619);
    hash ^= el.versionNonce;
    hash = Math.imul(hash, 16777619);
  }
  return `${count}:${versionSum}:${nonceXor >>> 0}:${hash >>> 0}`;
};

let lastSavedElementsSig: string | null = null;
let lastSavedAppStateJson: string | null = null;
let cachedSceneElementsBytes = 0;
let cachedSceneAppStateBytes = 0;
let legacyKeysPurged = false;

export const getIndexedSceneStorageSizes = () => ({
  elementsBytes: cachedSceneElementsBytes,
  appStateBytes: cachedSceneAppStateBytes,
});

const purgeLegacyLargeLocalStorageKeys = () => {
  if (legacyKeysPurged) {
    return;
  }
  legacyKeysPurged = true;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS);
    window.localStorage.removeItem(STORAGE_KEYS.LOCAL_STORAGE_APP_STATE);
    window.localStorage.removeItem(LEGACY_PRESENTER_SNAPSHOT_KEY);
  } catch {
    // ignore storage access errors
  }
};

/**
 * Reset in-memory diff caches (useful in unit tests).
 */
export const __resetLocalDataDiffCacheForTests = () => {
  lastSavedElementsSig = null;
  lastSavedAppStateJson = null;
  cachedSceneElementsBytes = 0;
  cachedSceneAppStateBytes = 0;
  legacyKeysPurged = false;
};

class LocalFileManager extends FileManager {
  clearObsoleteFiles = async (opts: { currentFileIds: FileId[] }) => {
    await entries(filesStore).then((entries) => {
      for (const [id, imageData] of entries as [FileId, BinaryFileData][]) {
        // if image is unused (not on canvas) & is older than 1 day, delete it
        // from storage. We check `lastRetrieved` we care about the last time
        // the image was used (loaded on canvas), not when it was initially
        // created.
        if (
          (!imageData.lastRetrieved ||
            Date.now() - imageData.lastRetrieved > 24 * 3600 * 1000) &&
          !opts.currentFileIds.includes(id as FileId)
        ) {
          del(id, filesStore);
        }
      }
    });
  };
}

const prepareAppStateForStorage = (appState: Partial<AppState>) => {
  const _appState = clearAppStateForLocalStorage(appState);

  if (
    _appState.openSidebar?.name === DEFAULT_SIDEBAR.name &&
    _appState.openSidebar.tab === CANVAS_SEARCH_TAB
  ) {
    _appState.openSidebar = null;
  }

  return _appState;
};

/**
 * Persists canvas elements & appState into IndexedDB (NOT localStorage!)
 * with strict structural/JSON diffing so identical ticks perform zero writes.
 *
 * Returns `true` if any data actually changed and was written.
 */
const saveDataStateToStorage = async (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
): Promise<boolean> => {
  const localStorageQuotaExceeded = appJotaiStore.get(
    localStorageQuotaExceededAtom,
  );
  try {
    const nonDeleted = getNonDeletedElements(elements);
    const elementsSig = computeElementsSignature(nonDeleted);
    const elementsChanged = elementsSig !== lastSavedElementsSig;

    const _appState = prepareAppStateForStorage(appState);
    const appStateJson = JSON.stringify(_appState);
    const appStateChanged = appStateJson !== lastSavedAppStateJson;

    if (!elementsChanged && !appStateChanged) {
      return false;
    }

    if (hasIndexedDB()) {
      const writes: [IDBValidKey, unknown][] = [];
      if (elementsChanged) {
        writes.push([SCENE_IDB_KEYS.ELEMENTS, nonDeleted]);
        cachedSceneElementsBytes = JSON.stringify(nonDeleted).length;
      }
      if (appStateChanged) {
        writes.push([SCENE_IDB_KEYS.APP_STATE, _appState]);
        cachedSceneAppStateBytes = appStateJson.length;
      }
      await setMany(writes, sceneStore);
      purgeLegacyLargeLocalStorageKeys();
    } else {
      // Fallback for non-IDB environments (e.g. headless jsdom tests): still diff-gated
      if (elementsChanged) {
        const serialized = JSON.stringify(nonDeleted);
        localStorage.setItem(STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS, serialized);
        cachedSceneElementsBytes = serialized.length;
      }
      if (appStateChanged) {
        localStorage.setItem(STORAGE_KEYS.LOCAL_STORAGE_APP_STATE, appStateJson);
        cachedSceneAppStateBytes = appStateJson.length;
      }
    }

    lastSavedElementsSig = elementsSig;
    lastSavedAppStateJson = appStateJson;
    updateBrowserStateVersion(STORAGE_KEYS.VERSION_DATA_STATE);

    if (localStorageQuotaExceeded) {
      appJotaiStore.set(localStorageQuotaExceededAtom, false);
    }
    return true;
  } catch (error: any) {
    console.error(error);
    if (isQuotaExceededError(error) && !localStorageQuotaExceeded) {
      appJotaiStore.set(localStorageQuotaExceededAtom, true);
    }
    return false;
  }
};

const isQuotaExceededError = (error: any) => {
  return (
    error instanceof DOMException &&
    (error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.name === "QUOTA_EXCEEDED_ERR" ||
      error.code === 22 ||
      error.code === 1014)
  );
};

type SavingLockTypes = "collaboration";

export class LocalData {
  private static _save = debounce(
    async (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
      onFilesSaved: () => void,
    ) => {
      await saveDataStateToStorage(elements, appState);

      // Only invoke IndexedDB file persistence when there are actually unsaved binary files
      const hasFiles = Object.keys(files).length > 0;
      if (hasFiles) {
        await this.fileStorage.saveFiles({
          elements,
          files,
        });
        onFilesSaved();
      }
    },
    SAVE_TO_LOCAL_STORAGE_TIMEOUT,
  );

  /**
   * Loads persisted scene (elements + appState) from IndexedDB, automatically
   * migrating and cleaning up any legacy large blobs previously stored in localStorage.
   */
  static loadSceneFromStorage = async (): Promise<
    ReturnType<typeof importFromLocalStorage>
  > => {
    // Always purge obsolete multi-MB presenter snapshot blobs from localStorage
    try {
      window.localStorage.removeItem(LEGACY_PRESENTER_SNAPSHOT_KEY);
    } catch {
      // ignore
    }

    if (hasIndexedDB()) {
      try {
        const [storedElements, storedAppState] = await getMany<
          ExcalidrawElement[] | Partial<AppState> | undefined
        >([SCENE_IDB_KEYS.ELEMENTS, SCENE_IDB_KEYS.APP_STATE], sceneStore);

        if (storedElements !== undefined || storedAppState !== undefined) {
          const elements = Array.isArray(storedElements)
            ? (storedElements as ExcalidrawElement[])
            : [];
          const appState =
            storedAppState && !Array.isArray(storedAppState)
              ? {
                  ...getDefaultAppState(),
                  ...clearAppStateForLocalStorage(storedAppState),
                }
              : null;

          // Seed diff cache so opening the app triggers zero redundant writes
          lastSavedElementsSig = computeElementsSignature(elements);
          if (appState) {
            const cleaned = prepareAppStateForStorage(appState);
            const json = JSON.stringify(cleaned);
            lastSavedAppStateJson = json;
            cachedSceneAppStateBytes = json.length;
          }
          cachedSceneElementsBytes = JSON.stringify(elements).length;
          purgeLegacyLargeLocalStorageKeys();
          return { elements, appState };
        }

        // One-time migration from legacy localStorage keys into IndexedDB
        const legacy = importFromLocalStorage();
        if (legacy.elements.length > 0 || legacy.appState) {
          const writes: [IDBValidKey, unknown][] = [];
          if (legacy.elements.length > 0) {
            writes.push([SCENE_IDB_KEYS.ELEMENTS, legacy.elements]);
            lastSavedElementsSig = computeElementsSignature(legacy.elements);
            cachedSceneElementsBytes = JSON.stringify(legacy.elements).length;
          }
          if (legacy.appState) {
            const cleaned = prepareAppStateForStorage(legacy.appState);
            writes.push([SCENE_IDB_KEYS.APP_STATE, cleaned]);
            const json = JSON.stringify(cleaned);
            lastSavedAppStateJson = json;
            cachedSceneAppStateBytes = json.length;
          }
          if (writes.length > 0) {
            await setMany(writes, sceneStore);
          }
          purgeLegacyLargeLocalStorageKeys();
          return legacy;
        }

        purgeLegacyLargeLocalStorageKeys();
        return { elements: [], appState: null };
      } catch (error) {
        console.warn("IndexedDB scene load failed, falling back to localStorage:", error);
      }
    }

    const fallback = importFromLocalStorage();
    lastSavedElementsSig = computeElementsSignature(fallback.elements);
    if (fallback.appState) {
      lastSavedAppStateJson = JSON.stringify(
        prepareAppStateForStorage(fallback.appState),
      );
    }
    return fallback;
  };

  /** Saves DataState, including files. Bails if saving is paused */
  static save = (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
    onFilesSaved: () => void,
  ) => {
    // we need to make the `isSavePaused` check synchronously (undebounced)
    if (!this.isSavePaused()) {
      this._save(elements, appState, files, onFilesSaved);
    }
  };

  static flushSave = () => {
    this._save.flush();
  };

  private static locker = new Locker<SavingLockTypes>();

  static pauseSave = (lockType: SavingLockTypes) => {
    this.locker.lock(lockType);
  };

  static resumeSave = (lockType: SavingLockTypes) => {
    this.locker.unlock(lockType);
  };

  static isSavePaused = () => {
    return document.hidden || this.locker.isLocked();
  };

  // ---------------------------------------------------------------------------

  static fileStorage = new LocalFileManager({
    onFileStatusChange: FileStatusStore.updateStatuses.bind(FileStatusStore),
    getFiles(ids) {
      return getMany(ids, filesStore).then(
        async (filesData: (BinaryFileData | undefined)[]) => {
          const loadedFiles: BinaryFileData[] = [];
          const erroredFiles = new Map<FileId, true>();

          const filesToSave: [FileId, BinaryFileData][] = [];

          filesData.forEach((data, index) => {
            const id = ids[index];
            if (data) {
              const _data: BinaryFileData = {
                ...data,
                lastRetrieved: Date.now(),
              };
              filesToSave.push([id, _data]);
              loadedFiles.push(_data);
            } else {
              erroredFiles.set(id, true);
            }
          });

          try {
            // save loaded files back to storage with updated `lastRetrieved`
            setMany(filesToSave, filesStore);
          } catch (error) {
            console.warn(error);
          }

          return { loadedFiles, erroredFiles };
        },
      );
    },
    async saveFiles({ addedFiles }) {
      const savedFiles = new Map<FileId, BinaryFileData>();
      const erroredFiles = new Map<FileId, BinaryFileData>();

      if (addedFiles.size === 0) {
        return { savedFiles, erroredFiles };
      }

      // before we use `storage` event synchronization, let's update the flag
      // optimistically. Hopefully nothing fails, and an IDB read executed
      // before an IDB write finishes will read the latest value.
      updateBrowserStateVersion(STORAGE_KEYS.VERSION_FILES);

      await Promise.all(
        [...addedFiles].map(async ([id, fileData]) => {
          try {
            await set(id, fileData, filesStore);
            savedFiles.set(id, fileData);
          } catch (error: any) {
            console.error(error);
            erroredFiles.set(id, fileData);
          }
        }),
      );

      return { savedFiles, erroredFiles };
    },
  });
}
export class LibraryIndexedDBAdapter {
  /** IndexedDB database and store name */
  private static idb_name = STORAGE_KEYS.IDB_LIBRARY;
  /** library data store key */
  private static key = "libraryData";

  private static store = createStore(
    `${LibraryIndexedDBAdapter.idb_name}-db`,
    `${LibraryIndexedDBAdapter.idb_name}-store`,
  );

  static async load() {
    const IDBData = await get<LibraryPersistedData>(
      LibraryIndexedDBAdapter.key,
      LibraryIndexedDBAdapter.store,
    );

    return IDBData || null;
  }

  static save(data: LibraryPersistedData): MaybePromise<void> {
    return set(
      LibraryIndexedDBAdapter.key,
      data,
      LibraryIndexedDBAdapter.store,
    );
  }
}

/** LS Adapter used only for migrating LS library data
 * to indexedDB */
export class LibraryLocalStorageMigrationAdapter {
  static load() {
    const LSData = localStorage.getItem(
      STORAGE_KEYS.__LEGACY_LOCAL_STORAGE_LIBRARY,
    );
    if (LSData != null) {
      const libraryItems: ImportedDataState["libraryItems"] =
        JSON.parse(LSData);
      if (libraryItems) {
        return { libraryItems };
      }
    }
    return null;
  }
  static clear() {
    localStorage.removeItem(STORAGE_KEYS.__LEGACY_LOCAL_STORAGE_LIBRARY);
  }
}

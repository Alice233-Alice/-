import {
  GREETING_INDEX_CDN_IMPORT,
  GREETING_INDEX_CHANNEL,
  GREETING_INDEX_DEV_IMPORT,
  GREETING_INDEX_GLOBAL_KEY,
  GREETING_INDEX_SCRIPT_NAME,
  type GreetingIndexGlobalApi,
  type GreetingIndexMessage,
  type GreetingIndexOpenOptions,
} from '../开场白索引/protocol';

const LOCAL_GREETING_SCRIPT_NAME = `${GREETING_INDEX_SCRIPT_NAME}-实时更新`;
const LOCAL_GREETING_SCRIPT_NAMES = new Set([GREETING_INDEX_SCRIPT_NAME, LOCAL_GREETING_SCRIPT_NAME]);
const LOCAL_GREETING_SCRIPT_CONTENT_PATTERN =
  /dist\/(?:开场白索引|%E5%BC%80%E5%9C%BA%E7%99%BD%E7%B4%A2%E5%BC%95)\/index\.js/i;
const LOCAL_MIN_API_VERSION = 4;
const LOCAL_READY_TIMEOUT_MS = 4500;
const LOCAL_READY_POLL_MS = 50;

function isUpToDateLocalApi(api: GreetingIndexGlobalApi | null | undefined): api is GreetingIndexGlobalApi {
  return Boolean(api && api.source === 'local' && (api.version ?? 0) >= LOCAL_MIN_API_VERSION);
}

function getReadyGlobalApi(): GreetingIndexGlobalApi | null {
  try {
    const candidate = (window.parent as unknown as Record<string, unknown>)?.[GREETING_INDEX_GLOBAL_KEY] as
      | Partial<GreetingIndexGlobalApi>
      | undefined;
    if (candidate && typeof candidate.open === 'function' && (candidate.version ?? 0) >= 2) {
      return candidate as GreetingIndexGlobalApi;
    }
  } catch {
    // ignore cross-frame read errors
  }
  return null;
}

async function isLocalPreviewAvailable(): Promise<boolean> {
  try {
    const response = await fetch('http://127.0.0.1:5502/__apeiria_preview__', {
      signal: AbortSignal.timeout(600),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function isLocalGreetingIndexScriptNode(node: Script): boolean {
  if (LOCAL_GREETING_SCRIPT_NAMES.has(node.name)) return true;
  return LOCAL_GREETING_SCRIPT_CONTENT_PATTERN.test(node.content ?? '');
}

function enableOrCreateLocalScriptInGlobalTree(): void {
  let activated = false;
  updateScriptTreesWith(
    trees => {
      const updated = trees.map(node => {
        if (!activated && node.type === 'script' && isLocalGreetingIndexScriptNode(node)) {
          activated = true;
          return {
            ...node,
            enabled: true,
            content: GREETING_INDEX_DEV_IMPORT,
          };
        }
        if (!activated && node.type === 'folder' && node.enabled && Array.isArray(node.scripts)) {
          const nextScripts = node.scripts.map(child => {
            if (!activated && isLocalGreetingIndexScriptNode(child)) {
              activated = true;
              return {
                ...child,
                enabled: true,
                content: GREETING_INDEX_DEV_IMPORT,
              };
            }
            return child;
          });
          if (activated) {
            return {
              ...node,
              scripts: nextScripts,
            };
          }
        }
        return node;
      });

      if (activated) {
        return updated;
      }

      return [
        ...updated,
        {
          type: 'script',
          enabled: true,
          name: LOCAL_GREETING_SCRIPT_NAME,
          id: crypto.randomUUID(),
          content: GREETING_INDEX_DEV_IMPORT,
          info: '本地实时预览：独立红颜画卷与开场白选定脚本',
          button: { enabled: true, buttons: [{ name: GREETING_INDEX_SCRIPT_NAME, visible: true }] },
          data: {},
          export_with: { data: true, button: true },
        },
      ];
    },
    { type: 'global' },
  );
}

function enableMatchingCharacterScript(): boolean {
  let activated = false;
  updateScriptTreesWith(
    trees => {
      return trees.map(node => {
        if (!activated && node.type === 'script' && node.name === GREETING_INDEX_SCRIPT_NAME) {
          activated = true;
          return { ...node, enabled: true };
        }
        return node;
      });
    },
    { type: 'character' },
  );
  return activated;
}

async function waitForLocalGreetingApi(timeoutMs = LOCAL_READY_TIMEOUT_MS): Promise<GreetingIndexGlobalApi | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const api = getReadyGlobalApi();
    if (isUpToDateLocalApi(api)) {
      return api;
    }
    await new Promise(resolve => window.setTimeout(resolve, LOCAL_READY_POLL_MS));
  }
  const finalApi = getReadyGlobalApi();
  return isUpToDateLocalApi(finalApi) ? finalApi : null;
}

async function ensureLocalGreetingIndexScriptRunning(): Promise<GreetingIndexGlobalApi | null> {
  const existing = getReadyGlobalApi();
  if (isUpToDateLocalApi(existing)) return existing;

  enableOrCreateLocalScriptInGlobalTree();
  return waitForLocalGreetingApi();
}

async function ensureRemoteGreetingIndexScriptRunning(): Promise<GreetingIndexGlobalApi | null> {
  const existing = getReadyGlobalApi();
  if (existing) return existing;

  const enabled = enableMatchingCharacterScript();
  if (!enabled) {
    // 若角色卡中无此脚本条目，则在角色卡脚本中自动补充线上入口
    updateScriptTreesWith(
      trees => [
        ...trees,
        {
          type: 'script',
          enabled: true,
          name: GREETING_INDEX_SCRIPT_NAME,
          id: crypto.randomUUID(),
          content: GREETING_INDEX_CDN_IMPORT,
          info: '独立红颜画卷与开场白选定脚本',
          button: { enabled: true, buttons: [{ name: GREETING_INDEX_SCRIPT_NAME, visible: true }] },
          data: {},
          export_with: { data: true, button: true },
        },
      ],
      { type: 'character' },
    );
  }

  try {
    await Promise.race([
      waitGlobalInitialized(GREETING_INDEX_GLOBAL_KEY),
      new Promise((_, reject) => window.setTimeout(() => reject(new Error('timeout')), LOCAL_READY_TIMEOUT_MS)),
    ]);
  } catch {
    // 继续检查全局对象是否已挂载
  }
  return getReadyGlobalApi();
}

export async function openStandaloneGreetingIndex(options?: GreetingIndexOpenOptions): Promise<void> {
  const existing = getReadyGlobalApi();
  if (isUpToDateLocalApi(existing)) {
    await existing.open(options);
    return;
  }

  const localDev = await isLocalPreviewAvailable();
  if (localDev) {
    const localApi = await ensureLocalGreetingIndexScriptRunning();
    if (localApi) {
      await localApi.open(options);
      return;
    }
    toastr.warning('正在加载本地预览「开场白索引」脚本，请稍候再试或检查全局脚本启用状态。');
    return;
  }

  if (existing) {
    await existing.open(options);
    return;
  }

  const api = await ensureRemoteGreetingIndexScriptRunning();
  if (api) {
    await api.open(options);
    return;
  }

  try {
    const message: GreetingIndexMessage = {
      channel: GREETING_INDEX_CHANNEL,
      type: 'open',
      options,
    };
    window.parent.postMessage(message, '*');
  } catch {
    // ignore postMessage errors
  }

  if (!getReadyGlobalApi()) {
    toastr.warning('正在加载独立「开场白索引」脚本，请稍候再试或检查角色脚本启用状态。');
  }
}

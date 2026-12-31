/**
 * v0.1.10 应用内更新：多源自动回退编排器（P0-2）。
 *
 * 职责：
 * - 源序列：镜像优先（ghfast.top → ghproxy.net）+ GitHub 直连兜底；
 * - 任一源检查/下载/验签成功即止；失败自动切下一源；
 * - 手动锁定源后只走该源（锁源选择在更新弹窗内，不写选项页）；
 * - 全部源失败：给明确错误列表 + GitHub Releases 手动下载入口，不卡死、不假装成功。
 *
 * 镜像形态约束：镜像只代理 release 资产与更新清单 JSON 的下载
 * （ghproxy.net 不支持项目文件夹，不用于拉仓库目录）。
 * Rust `typdoc_updater_check_source` 用 mirrorPrefix 把清单里的 GitHub 安装包直链
 * 改写为「镜像前缀 + 直链」，使安装包下载与清单检查走同一源。
 */

/** 更新源。endpoint = 清单 JSON；mirrorPrefix = 安装包下载改写前缀（直连源为 null）。 */
export interface UpdaterSource {
  id: string;
  label: string;
  endpoint: string;
  mirrorPrefix: string | null;
}

const RAW_LATEST_URL =
  'https://raw.githubusercontent.com/MichaelZhouZ-studio/typdoc/main/updates/latest.json';

/** 源序列：ghfast.top → ghproxy.net → GitHub Releases 直连（规格指定顺序）。 */
export const UPDATE_SOURCES: UpdaterSource[] = [
  {
    id: 'ghfast',
    label: '镜像 ghfast.top',
    endpoint: `https://ghfast.top/${RAW_LATEST_URL}`,
    mirrorPrefix: 'https://ghfast.top/',
  },
  {
    id: 'ghproxy',
    label: '镜像 ghproxy.net',
    endpoint: `https://ghproxy.net/${RAW_LATEST_URL}`,
    mirrorPrefix: 'https://ghproxy.net/',
  },
  {
    id: 'github',
    label: 'GitHub 直连',
    endpoint: RAW_LATEST_URL,
    mirrorPrefix: null,
  },
];

/** 全部源失败时的手动下载入口。 */
export const RELEASES_MANUAL_URL = 'https://github.com/MichaelZhouZ-studio/typdoc/releases/latest';

/** 单源检查超时上限（秒）：启动静默检查不长时间挂起。 */
export const CHECK_TIMEOUT_SECS = 8;

/** 桥接 updater 命令所需的最小接口（便于离线注入 mock）。 */
export interface UpdaterApi {
  checkSource(endpoint: string, mirrorPrefix: string | null, timeoutSecs: number): Promise<{
    updateAvailable: boolean;
    version?: string | null;
    notes?: string | null;
    sourceUsed: string;
    error?: string | null;
  }>;
  install(): Promise<void>;
  /** 手动下载入口（全源失败时打开 GitHub Releases；浏览器/测试可缺省）。 */
  openManualPage?(url: string): void | Promise<void>;
}

/** 锁源后只返回该源；未锁/锁无效按默认顺序全量返回。 */
export function orderedSources(lockedSourceId: string | null | undefined): UpdaterSource[] {
  if (lockedSourceId) {
    const locked = UPDATE_SOURCES.find((s) => s.id === lockedSourceId);
    if (locked) return [locked];
  }
  return [...UPDATE_SOURCES];
}

export type UpdateCheckOutcome =
  | { status: 'up-to-date' }
  | { status: 'available'; version: string; notes: string; sourceId: string }
  | { status: 'failed'; errors: string[]; manualUrl: string };

/**
 * 检查更新：按源顺序尝试，任一源成功即止；全部失败返回错误列表与手动入口。
 * 不会把失败误报为成功（每源错误都记录）。
 */
export async function checkUpdate(
  api: UpdaterApi,
  opts: { lockedSource?: string | null } = {},
): Promise<UpdateCheckOutcome> {
  const sources = orderedSources(opts.lockedSource ?? null);
  const errors: string[] = [];
  for (const source of sources) {
    let res: Awaited<ReturnType<typeof api.checkSource>>;
    try {
      res = await api.checkSource(source.endpoint, source.mirrorPrefix, CHECK_TIMEOUT_SECS);
    } catch (e) {
      errors.push(`${source.label}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    if (res.error) {
      errors.push(`${source.label}: ${res.error}`);
      continue;
    }
    if (res.updateAvailable && res.version) {
      return { status: 'available', version: res.version, notes: res.notes ?? '', sourceId: source.id };
    }
    // 任一可用源确认「已是最新」即成功返回（清单内容各源一致）
    return { status: 'up-to-date' };
  }
  return { status: 'failed', errors, manualUrl: RELEASES_MANUAL_URL };
}

export type InstallOutcome =
  | { status: 'installing'; sourceId: string }
  | { status: 'install-failed'; errors: string[]; manualUrl: string };

/**
 * 下载并安装（从 startSourceId 起按顺序回退）：
 * 每次安装前先对当前源重新检查（Rust 侧 pending 更新在安装调用时被消费，
 * 失败后必须重新取得），安装失败（含验签失败）自动切下一源。
 * 锁源时只尝试该源。重试有界（源数量上限），不无限循环。
 */
export async function installUpdateFlow(
  api: UpdaterApi,
  startSourceId: string,
  opts: { lockedSource?: string | null } = {},
): Promise<InstallOutcome> {
  const all = opts.lockedSource
    ? orderedSources(opts.lockedSource)
    : UPDATE_SOURCES.slice(Math.max(0, UPDATE_SOURCES.findIndex((s) => s.id === startSourceId)));
  const errors: string[] = [];
  for (const source of all) {
    let res: Awaited<ReturnType<typeof api.checkSource>>;
    try {
      res = await api.checkSource(source.endpoint, source.mirrorPrefix, CHECK_TIMEOUT_SECS);
    } catch (e) {
      errors.push(`${source.label}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    if (res.error || !res.updateAvailable || !res.version) {
      errors.push(`${source.label}: ${res.error ?? '检查未返回可用更新'}`);
      continue;
    }
    try {
      await api.install();
      return { status: 'installing', sourceId: source.id };
    } catch (e) {
      // 下载失败或验签不通过 → 记录并切下一源
      errors.push(`${source.label}: 下载/验签失败 ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
  }
  return { status: 'install-failed', errors, manualUrl: RELEASES_MANUAL_URL };
}

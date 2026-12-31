import type { SidecarData } from '../services/types';

/**
 * TypDoc 插件机制架构预留（v0.0.4 仅接口与 manifest 声明，不实现市场或加载器）。
 * 对应 Word「加载项」与 Ribbon 扩展点；作为 v0.1.x / 1.0 插件机制的基础。
 *
 * 受限 API 边界：
 * - 允许：读当前文档模型（TipTap JSON）、读写 sidecar（state.json）、调用已注册命令；
 * - 禁止：直接改写 `.typ` 源码、直接写用户文件、绕过 close/save 生命周期。
 */
export type ContributionPoint =
  | { kind: 'ribbonButton'; tab: 'home' | 'insert' | 'view' | 'review'; label: string; commandId: string }
  | { kind: 'command'; id: string; title: string }
  | { kind: 'settingsPage'; id: string; title: string }
  | { kind: 'statusBarItem'; id: string; align: 'left' | 'right' };

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  /** 第一方空壳或第三方声明；v0.0.4 不执行任何加载动作。 */
  enabled: boolean;
  contributes: ContributionPoint[];
  permissions: ('readDocumentModel' | 'readSidecar' | 'writeSidecar' | 'invokeCommand')[];
}

export interface PluginApi {
  readDocumentModel(): unknown;
  readSidecar(): SidecarData | null;
  writeSidecar(patch: Partial<SidecarData>): void;
  invokeCommand(commandId: string, args?: Record<string, unknown>): Promise<unknown>;
}

export type PluginFactory = (api: PluginApi) => { dispose?: () => void };

export class PluginHost {
  private readonly manifests = new Map<string, PluginManifest>();
  private readonly factories = new Map<string, PluginFactory>();

  register(manifest: PluginManifest, factory?: PluginFactory): void {
    this.manifests.set(manifest.id, manifest);
    if (factory) this.factories.set(manifest.id, factory);
  }

  listManifests(): PluginManifest[] {
    return Array.from(this.manifests.values());
  }

  contributions(point?: ContributionPoint['kind']): ContributionPoint[] {
    const all = Array.from(this.manifests.values())
      .filter((m) => m.enabled)
      .flatMap((m) => m.contributes);
    return point ? all.filter((c) => c.kind === point) : all;
  }

  /** v0.1.x 起实现；v0.0.4 不激活任何插件实例。 */
  load(_pluginId: string, _api: PluginApi): void {
    // 仅预留入口，防止提前实现插件市场与第三方代码执行。
  }

  dispose(): void {
    this.factories.clear();
  }
}

import { PluginHost } from './PluginHost';
import type { PluginManifest } from './PluginHost';

/** 第一方「Git 集成」「AI 助手」仅留空壳声明，不实现、不激活。 */
export const FIRST_PARTY_PLACEHOLDERS: PluginManifest[] = [
  {
    id: 'typdoc.git-integration',
    name: 'Git 集成（占位）',
    version: '0.0.0',
    // 空壳声明可见于贡献点清单；PluginHost.load 在 v0.0.4 为 no-op，不加载任何代码。
    enabled: true,
    contributes: [
      { kind: 'ribbonButton', tab: 'review', label: '版本对比', commandId: 'git.diff' },
      { kind: 'settingsPage', id: 'git', title: 'Git' },
    ],
    permissions: ['readDocumentModel', 'readSidecar'],
  },
  {
    id: 'typdoc.ai-assistant',
    name: 'AI 助手（占位）',
    version: '0.0.0',
    // 空壳声明可见于贡献点清单；PluginHost.load 在 v0.0.4 为 no-op，不加载任何代码。
    enabled: true,
    contributes: [
      { kind: 'ribbonButton', tab: 'review', label: 'AI 润色', commandId: 'ai.polish' },
      { kind: 'statusBarItem', id: 'ai.status', align: 'right' },
    ],
    permissions: ['readDocumentModel', 'invokeCommand'],
  },
];

export function createPluginHost(): PluginHost {
  const host = new PluginHost();
  for (const manifest of FIRST_PARTY_PLACEHOLDERS) {
    host.register(manifest);
  }
  return host;
}

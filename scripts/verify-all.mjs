#!/usr/bin/env node
/**
 * v0.1.8 一键回归（npm run verify:all）：
 * 串行执行 build → verify-core → verify-dom → cargo check → cargo test --release。
 * 任一阶段失败立即以该阶段退出码结束，并打印失败阶段。
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const steps = [
  { name: 'build (npm run build)', cmd: 'npm run build', cwd: root },
  { name: 'verify-core', cmd: 'node scripts/verify-core.mjs', cwd: root },
  { name: 'verify-dom', cmd: 'node scripts/verify-dom.mjs', cwd: root },
  { name: 'cargo check', cmd: 'cargo check', cwd: join(root, 'src-tauri') },
  { name: 'cargo test --release', cmd: 'cargo test --release', cwd: join(root, 'src-tauri') },
];

const started = Date.now();
for (let i = 0; i < steps.length; i += 1) {
  const step = steps[i];
  console.log(`\n[verify:all] (${i + 1}/${steps.length}) ${step.name}`);
  const res = spawnSync(step.cmd, {
    cwd: step.cwd,
    shell: true,
    stdio: 'inherit',
    env: process.env,
  });
  if (res.error) {
    console.error(`[verify:all] FAILED at stage: ${step.name} (spawn error: ${res.error.message})`);
    process.exit(1);
  }
  if (res.status !== 0) {
    console.error(`[verify:all] FAILED at stage: ${step.name} (exit ${res.status})`);
    process.exit(res.status ?? 1);
  }
}
console.log(`\n[verify:all] ALL PASS (${steps.length} stages, ${((Date.now() - started) / 1000).toFixed(1)}s)`);

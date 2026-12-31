#!/usr/bin/env node
/**
 * 构建前磁盘纪律守卫（v0.1.3）：
 * 1) 清理 Cargo 目标目录中累积的过期 `release/build/typdoc/<hash>` 构建输出（每份约 200–300MB），仅保留最新一份；
 * 2) 检查目标盘可用空间，低于阈值直接报错退出，避免再次把 C 盘写到 0 字节。
 * 可用环境变量：CARGO_TARGET_DIR（默认 C:\typdoc-target）、TYPDOC_MIN_FREE_MB（默认 1500）、TYPDOC_SKIP_GUARD=1（跳过）。
 */
import fs from 'node:fs';
import path from 'node:path';

if (process.env.TYPDOC_SKIP_GUARD === '1') {
  console.log('[build-guard] TYPDOC_SKIP_GUARD=1，跳过磁盘守卫');
  process.exit(0);
}

const targetDir = process.env.CARGO_TARGET_DIR || 'C:\\typdoc-target';
const minFreeMB = Number(process.env.TYPDOC_MIN_FREE_MB || 1500);
const keepLatest = Number(process.env.TYPDOC_KEEP_BUILD_DIRS || 1);

function freeMB(dir) {
  try {
    const st = fs.statfsSync(dir);
    return Math.floor((Number(st.bavail) * Number(st.bsize)) / 1048576);
  } catch {
    return null;
  }
}

function safeSizeMB(dir) {
  let total = 0;
  const walk = (p) => {
    let entries;
    try {
      entries = fs.readdirSync(p, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(p, e.name);
      try {
        if (e.isDirectory()) walk(full);
        else total += fs.statSync(full).size;
      } catch { /* 忽略并发消失的文件 */ }
    }
  };
  walk(dir);
  return Math.round(total / 1048576);
}

// 1) 清理过期哈希目录
const typdocBuild = path.join(targetDir, 'release', 'build', 'typdoc');
let pruned = 0;
let freedMB = 0;
if (fs.existsSync(typdocBuild)) {
  const dirs = fs
    .readdirSync(typdocBuild, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => {
      const full = path.join(typdocBuild, e.name);
      let mtime = 0;
      try { mtime = fs.statSync(full).mtimeMs; } catch { /* ignore */ }
      return { full, name: e.name, mtime };
    })
    .sort((a, b) => b.mtime - a.mtime);
  const stale = dirs.slice(keepLatest);
  for (const d of stale) {
    const size = safeSizeMB(d.full);
    try {
      fs.rmSync(d.full, { recursive: true, force: true });
      pruned += 1;
      freedMB += size;
    } catch (err) {
      console.warn(`[build-guard] 跳过无法清理的旧构建目录 ${d.name}: ${err.code || err.message}`);
    }
  }
  if (pruned > 0) {
    console.log(`[build-guard] 已清理 ${pruned} 个过期构建目录，释放约 ${freedMB}MB（保留：${dirs[0]?.name ?? '无'}）`);
  } else if (dirs.length > 0) {
    console.log(`[build-guard] release/build/typdoc 仅 ${dirs.length} 份，无需清理`);
  }
}

// 2) 检查可用空间
const probe = fs.existsSync(targetDir) ? targetDir : path.parse(path.resolve(targetDir)).root;
const free = freeMB(probe);
if (free == null) {
  console.warn(`[build-guard] 无法读取 ${probe} 可用空间，跳过空间检查`);
  process.exit(0);
}
console.log(`[build-guard] ${probe} 可用空间 ${free}MB（阈值 ${minFreeMB}MB）`);
if (free < minFreeMB) {
  console.error(`\n[build-guard] 构建已中止：${probe} 可用空间仅 ${free}MB，低于安全阈值 ${minFreeMB}MB。`);
  console.error('请先释放空间再构建，例如：');
  console.error('  - 清理过期 Cargo 构建输出：删除 ' + path.join(targetDir, 'release', 'build', 'typdoc') + ' 下除最新一份外的哈希目录');
  console.error('  - 清理可重新下载的缓存：%LocalAppData%\\npm-cache\\_cacache、%USERPROFILE%\\.cargo\\registry\\cache');
  console.error('  - 或把 CARGO_TARGET_DIR 指向空间充足的分区（如 D:\\typdoc-target）后重试');
  console.error('  - 确认仍有把握时可用 TYPDOC_MIN_FREE_MB=800 调低阈值，或 TYPDOC_SKIP_GUARD=1 跳过\n');
  process.exit(1);
}

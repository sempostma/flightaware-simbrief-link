#!/usr/bin/env node
import path from 'node:path';
import fs from 'fs-extra';
import chokidar from 'chokidar';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');

async function copyAll() {
  await fs.ensureDir(distDir);
  await fs.copy(srcDir, distDir, {
    filter: (src) => !src.endsWith('.map')
  });
  console.log(`[build] Copied src -> dist at ${new Date().toISOString()}`);
}

async function buildOnce() {
  await copyAll();
}

async function watch() {
  await copyAll();
  const watcher = chokidar.watch(srcDir, { ignoreInitial: true });
  watcher.on('all', async (event, filePath) => {
    const rel = path.relative(srcDir, filePath);
    const dest = path.join(distDir, rel);
    try {
      if (event === 'add' || event === 'change') {
        await fs.ensureDir(path.dirname(dest));
        await fs.copy(filePath, dest);
        console.log(`[watch] ${event}: ${rel}`);
      } else if (event === 'unlink') {
        await fs.remove(dest);
        console.log(`[watch] removed: ${rel}`);
      } else if (event === 'addDir') {
        await fs.ensureDir(dest);
        console.log(`[watch] dir added: ${rel}`);
      } else if (event === 'unlinkDir') {
        await fs.remove(dest);
        console.log(`[watch] dir removed: ${rel}`);
      }
    } catch (err) {
      console.error('[watch] error:', err);
    }
  });
}

const isWatch = process.argv.includes('--watch');
if (isWatch) {
  watch();
} else {
  buildOnce();
}

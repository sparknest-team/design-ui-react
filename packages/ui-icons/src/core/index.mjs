import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export const pascalCase = (value) =>
  value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

export async function svgFiles(root) {
  const entries = await readdir(root, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const path = resolve(root, entry.name)
        return entry.isDirectory() ? svgFiles(path) : path.endsWith('.svg') ? [path] : []
      }),
    )
  )
    .flat()
    .sort()
}

export function parseStaticSvg(svg, label = '') {
  const suffix = label ? ` for ${label}` : ''
  const match = /^\s*<svg\b([^>]*)>([\s\S]*?)<\/svg>\s*$/i.exec(svg ?? '')
  if (!match || /<(?:script|foreignObject|iframe|image|style|use|a)\b|\bon[a-z]+\s*=|(?:href|src)\s*=|url\s*\(|<!|<\?/i.test(svg)) {
    throw new Error(`Expected static self-contained SVG${suffix}`)
  }
  const viewBox = /\bviewBox=["']([^"']+)["']/.exec(match[1])?.[1]
  if (!viewBox || !/^[\d.\s,-]+$/.test(viewBox)) {
    throw new Error(`Expected numeric SVG viewBox${suffix}`)
  }
  return { attrs: match[1], inner: match[2], viewBox }
}

export function iconSpinStylesheet(classPrefix) {
  return `svg.${classPrefix}--spin {
  animation: ${classPrefix}-spin var(--${classPrefix.replace(/-svg-icon$/, '')}-spin-duration, 1s) infinite linear;
}

@keyframes ${classPrefix}-spin {
  from { rotate: 0deg; }
  to { rotate: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  svg.${classPrefix}--spin { animation: none; }
}
`
}

export async function syncGeneratedIconFiles({
  sourceRoot,
  expected,
  icons,
  check = false,
  isStaleEntry = () => false,
}) {
  const stale = []
  for (const [target, content] of expected) {
    const path = resolve(sourceRoot, target)
    if (check) {
      try {
        if ((await readFile(path, 'utf8')) !== content) stale.push(target)
      } catch {
        stale.push(target)
      }
    } else {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, content)
    }
  }

  const expectedKeys = new Set(expected.keys())
  try {
    for (const entry of await readdir(sourceRoot, { withFileTypes: true })) {
      if (!expectedKeys.has(entry.name) && isStaleEntry(entry)) {
        if (check) stale.push(entry.name)
        else await rm(resolve(sourceRoot, entry.name), { recursive: true, force: true })
      }
    }
  } catch (error) {
    if (check || error?.code !== 'ENOENT') throw error
  }
  if (stale.length) throw new Error(`Generated icon sources are stale:\n${stale.join('\n')}`)
  return { iconCount: icons.length, fileCount: expected.size }
}

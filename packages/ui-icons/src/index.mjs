import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'

const pascalCase = (value) =>
  value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

async function svgFiles(root) {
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

export function generateIconSource({ name, svg }) {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name ?? '')) throw new Error('Expected PascalCase icon name')
  const match = /^\s*<svg\b([^>]*)>([\s\S]*?)<\/svg>\s*$/i.exec(svg ?? '')
  if (!match || /<(?:script|foreignObject|iframe|image|style|use|a)\b|\bon[a-z]+\s*=|(?:href|src)\s*=|url\s*\(|<!|<\?/i.test(svg)) {
    throw new Error('Expected static self-contained SVG')
  }
  const rootProps = {}
  const attributes = {
    fill: 'fill',
    stroke: 'stroke',
    'stroke-width': 'strokeWidth',
    'stroke-linecap': 'strokeLinecap',
    'stroke-linejoin': 'strokeLinejoin',
    'fill-rule': 'fillRule',
    'clip-rule': 'clipRule',
    opacity: 'opacity',
  }
  for (const [, key, value] of match[1].matchAll(/([\w-]+)=["']([^"']*)["']/g)) {
    if (attributes[key]) rootProps[attributes[key]] = value
  }
  const viewBox = /\bviewBox=["']([^"']+)["']/.exec(match[1])?.[1]
  if (!viewBox || !/^[\d.\s,-]+$/.test(viewBox)) throw new Error('Expected numeric SVG viewBox')
  return `import { createElement, type SVGProps } from 'react';\nexport function ${name}(props: SVGProps<SVGSVGElement>) { return createElement('svg', { viewBox: ${JSON.stringify(viewBox)}, width: '1em', height: '1em', fill: 'currentColor', ...${JSON.stringify(rootProps)}, 'aria-hidden': true, ...props, dangerouslySetInnerHTML: { __html: ${JSON.stringify(match[2])} } }); }\n`
}

function fullIconSource({ name, svg, classPrefix }) {
  const match = /^\s*<svg\b([^>]*)>([\s\S]*?)<\/svg>\s*$/i.exec(svg ?? '')
  if (!match || /<(?:script|foreignObject|iframe|image|style|use|a)\b|\bon[a-z]+\s*=|(?:href|src)\s*=|url\s*\(|<!|<\?/i.test(svg)) {
    throw new Error(`Expected static self-contained SVG for ${name}`)
  }
  const viewBox = /\bviewBox=["']([^"']+)["']/.exec(match[1])?.[1]
  if (!viewBox || !/^[\d.\s,-]+$/.test(viewBox)) throw new Error(`Expected numeric SVG viewBox for ${name}`)
  const rootUsesNoFill = /\bfill=["']none["']/i.test(match[1])
  return `import { createElement, type CSSProperties, type SVGProps } from 'react';
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'color'> {
  size?: string | number;
  color?: string;
  title?: string;
  rotate?: number;
  spin?: boolean;
}
const numericSizeRE = /^-?(?:\\d+|\\d*\\.\\d+)$/;
export function ${name}({ size, color, title, rotate, spin, className, style, ...rest }: IconProps) {
  const classes = ['${classPrefix}', spin ? '${classPrefix}--spin' : '', className].filter(Boolean).join(' ');
  const mergedStyle: CSSProperties = {
    width: '1em',
    height: '1em',
    flexShrink: 0,
    color,
    fontSize: typeof size === 'number' || (typeof size === 'string' && numericSizeRE.test(size.trim())) ? \`\${size}px\` : size,
    transform: rotate ? \`rotate(\${rotate}deg)\` : undefined,
    ...style,
  };
  return createElement(
    'svg',
    {
      viewBox: ${JSON.stringify(viewBox)},
      fill: ${JSON.stringify(rootUsesNoFill ? 'none' : 'currentColor')},
      role: 'img',
      'aria-hidden': title ? 'false' : 'true',
      className: classes,
      style: mergedStyle,
      ...rest,
    },
    title ? createElement('title', null, title) : null,
    createElement('g', { dangerouslySetInnerHTML: { __html: ${JSON.stringify(match[2])} } }),
  );
}
`
}

export async function generateReactIcons({
  svgRoot,
  sourceRoot,
  exportPrefix = 'Icon',
  classPrefix = 'ui-icon',
  check = false,
}) {
  const expected = new Map()
  expected.set(
    '../style.css',
    `svg.${classPrefix}--spin {
  animation: ${classPrefix}-spin var(--${classPrefix.replace(/-svg-icon$/, '')}-spin-duration, 1s) infinite linear;
}

@keyframes ${classPrefix}-spin {
  from { rotate: 0deg; }
  to { rotate: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  svg.${classPrefix}--spin { animation: none; }
}
`,
  )

  const icons = []
  const names = new Map()
  for (const path of await svgFiles(svgRoot)) {
    const svg = await readFile(path, 'utf8')
    const rawName = basename(path, '.svg')
    const fileName = `icon-${rawName}`
    const componentName = `${exportPrefix}${pascalCase(rawName)}`
    if (names.has(componentName)) throw new Error(`Duplicate icon ${componentName}: ${names.get(componentName)} and ${path}`)
    names.set(componentName, path)
    icons.push({ fileName, componentName })
    expected.set(`${fileName}.tsx`, fullIconSource({ name: componentName, svg, classPrefix }))
  }

  expected.set(
    'index.ts',
    `export const iconNames = ${JSON.stringify(icons.map(({ fileName }) => fileName.slice(5)))} as const;\n${icons
      .map(({ fileName, componentName }) => `export { ${componentName} } from './${fileName}';`)
      .join('\n')}\n`,
  )
  expected.set('icons.json', `${JSON.stringify(icons, null, 2)}\n`)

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

  const expectedFiles = new Set(expected.keys())
  try {
    for (const entry of await readdir(sourceRoot, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.startsWith('icon-') && entry.name.endsWith('.tsx') && !expectedFiles.has(entry.name)) {
        if (check) stale.push(entry.name)
        else await rm(resolve(sourceRoot, entry.name), { force: true })
      }
    }
  } catch (error) {
    if (check || error?.code !== 'ENOENT') throw error
  }
  if (stale.length) throw new Error(`Generated icon sources are stale:\n${stale.join('\n')}`)
  return { iconCount: icons.length, fileCount: expected.size }
}

import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import {
  iconSpinStylesheet,
  parseStaticSvg,
  pascalCase,
  svgFiles,
  syncGeneratedIconFiles,
} from '../core/index.mjs'

export function generateIconSource({ name, svg }) {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name ?? '')) throw new Error('Expected PascalCase icon name')
  const { attrs, inner, viewBox } = parseStaticSvg(svg)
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
  for (const [, key, value] of attrs.matchAll(/([\w-]+)=["']([^"']*)["']/g)) {
    if (attributes[key]) rootProps[attributes[key]] = value
  }
  return `import { createElement, type SVGProps } from 'react';\nexport function ${name}(props: SVGProps<SVGSVGElement>) { return createElement('svg', { viewBox: ${JSON.stringify(viewBox)}, width: '1em', height: '1em', fill: 'currentColor', ...${JSON.stringify(rootProps)}, 'aria-hidden': true, ...props, dangerouslySetInnerHTML: { __html: ${JSON.stringify(inner)} } }); }\n`
}

function fullIconSource({ name, svg, classPrefix }) {
  const { attrs, inner, viewBox } = parseStaticSvg(svg, name)
  const rootUsesNoFill = /\bfill=["']none["']/i.test(attrs)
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
    createElement('g', { dangerouslySetInnerHTML: { __html: ${JSON.stringify(inner)} } }),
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
  expected.set('../style.css', iconSpinStylesheet(classPrefix))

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

  return syncGeneratedIconFiles({
    sourceRoot,
    expected,
    icons,
    check,
    isStaleEntry: (entry) => entry.isFile() && entry.name.startsWith('icon-') && entry.name.endsWith('.tsx'),
  })
}

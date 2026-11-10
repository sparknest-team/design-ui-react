export function generateIconSource({ name, svg }) {
 if (!/^[A-Z][A-Za-z0-9]*$/.test(name ?? '')) throw new Error('Expected PascalCase icon name')
 const match = /^\s*<svg\b([^>]*)>([\s\S]*?)<\/svg>\s*$/i.exec(svg ?? '')
 if (!match || /<(?:script|foreignObject|iframe|image|style|use|a)\b|\bon[a-z]+\s*=|(?:href|src)\s*=|url\s*\(|<!|<\?/i.test(svg)) throw new Error('Expected static self-contained SVG')
 const rootProps = {}
 const attributes = { fill: 'fill', stroke: 'stroke', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'fill-rule': 'fillRule', 'clip-rule': 'clipRule', opacity: 'opacity' }
 for (const [, key, value] of match[1].matchAll(/([\w-]+)=["']([^"']*)["']/g)) if (attributes[key]) rootProps[attributes[key]] = value
 const viewBox=/\bviewBox=["']([^"']+)["']/.exec(match[1])?.[1]
 if (!viewBox || !/^[\d.\s,-]+$/.test(viewBox)) throw new Error('Expected numeric SVG viewBox')
 return `import { createElement, type SVGProps } from 'react';\nexport function ${name}(props: SVGProps<SVGSVGElement>) { return createElement('svg', { viewBox: ${JSON.stringify(viewBox)}, width: '1em', height: '1em', fill: 'currentColor', ...${JSON.stringify(rootProps)}, 'aria-hidden': true, ...props, dangerouslySetInnerHTML: { __html: ${JSON.stringify(match[2])} } }); }\n`
}

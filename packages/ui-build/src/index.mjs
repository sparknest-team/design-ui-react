import { build } from 'tsup'
import less from 'less'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

export function libraryEntries(components) {
  if (!Array.isArray(components) || !components.length || components.some(name => !/^[a-z][a-z0-9-]*$/.test(name))) throw new Error('Expected component directory names')
  return { index: 'src/index.ts', ...Object.fromEntries(components.map(name => [`${name}/index`, `src/${name}/index.ts`])) }
}
export async function buildLibrary({ components, styleImports, fullStyleImports, bundledDependencies = [], root = process.cwd() }) {
  const entry = libraryEntries(components)
  for (const name of components) if (!styleImports[name]?.length) throw new Error(`Missing style imports: ${name}`)
  if (!fullStyleImports?.length) throw new Error('Missing full style imports')
  await build({ entry: Object.fromEntries(Object.entries(entry).map(([name, file]) => [name, path.resolve(root, file)])), outDir: path.resolve(root, 'es'), format: ['esm', 'cjs'], dts: true, clean: true, splitting: false, sourcemap: true, target: 'es2020', external: ['react', 'react-dom', 'react/jsx-runtime'], noExternal: bundledDependencies, banner: { js: '\"use client\";' } })
  const compileStyles = async (imports, filename) => (await less.render(imports.map(file => `@import ${JSON.stringify(file)};`).join('\n'), { filename: path.resolve(root, filename), javascriptEnabled: true })).css
  for (const name of components) {
    const css = await compileStyles(styleImports[name], `src/${name}/style/react-entry.less`)
    const output = path.resolve(root, 'es', name)
    await mkdir(path.join(output, 'style'), { recursive: true })
    await writeFile(path.join(output, 'style.css'), css)
    await writeFile(path.join(output, 'style/index.js'), 'import "../style.css";\n')
    await writeFile(path.join(output, 'style/index.cjs'), 'require("../style.css");\n')
    await writeFile(path.join(output, 'style/index.d.ts'), 'export {};\n')
  }
  await writeFile(path.resolve(root, 'es/style.css'), await compileStyles(fullStyleImports, 'src/style/react-entry.less'))
  console.log('React JS, declarations, full and per-component CSS built')
}

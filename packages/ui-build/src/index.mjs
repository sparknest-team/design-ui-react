import { build } from 'tsdown'
import less from 'less'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

export function libraryEntries(components) {
  if (!Array.isArray(components) || !components.length || components.some(name => typeof name !== 'string' || name.split('/').some(segment => !/^[a-z][a-z0-9-]*$/.test(segment)))) throw new Error('Expected component directory names')
  return { index: 'src/index.ts', ...Object.fromEntries(components.map(name => [`${name}/index`, `src/${name}/index.ts`])) }
}
export async function buildLibrary({ components, modules = [], styleImports, fullStyleImports, bundledDependencies = [], externalDeclarationDependencies, tsconfig, root = process.cwd() }) {
  const entry = libraryEntries([...components, ...modules])
  for (const name of components) if (!styleImports[name]?.length) throw new Error(`Missing style imports: ${name}`)
  if (!fullStyleImports?.length) throw new Error('Missing full style imports')
  await build({
    cwd: root,
    tsconfig: tsconfig && path.resolve(root, tsconfig),
    entry: Object.fromEntries(Object.entries(entry).map(([name, file]) => [name, path.resolve(root, file)])),
    outDir: path.resolve(root, 'es'),
    format: ['esm', 'cjs'],
    fixedExtension: false,
    dts: { generator: 'tsgo' },
    clean: true,
    splitting: true,
    sourcemap: true,
    target: 'es2019',
    deps: {
      neverBundle: ['react', 'react-dom', 'react/jsx-runtime'],
      alwaysBundle: bundledDependencies,
      dts: { alwaysBundle: bundledDependencies, neverBundle: externalDeclarationDependencies },
    },
    outputOptions: { exports: 'named' },
    banner: { js: '"use client";' },
  })
  const compileStyles = async (imports, filename) => (await less.render(imports.map(file => `@import ${JSON.stringify(file)};`).join('\n'), { filename: path.resolve(root, filename), javascriptEnabled: true })).css
  for (const [name, imports] of Object.entries(styleImports)) {
    const css = await compileStyles(imports, `src/${name}/style/react-entry.less`)
    const output = path.resolve(root, 'es', name)
    await mkdir(path.join(output, 'style'), { recursive: true })
    await writeFile(path.join(output, 'style.css'), css)
    await writeFile(path.join(output, 'style/index.js'), 'import "../style.css";\n')
    await writeFile(path.join(output, 'style/index.cjs'), 'require("../style.css");\n')
    await writeFile(path.join(output, 'style/index.d.ts'), 'export {};\n')
    await writeFile(path.join(output, 'style/index.d.cts'), 'export {};\n')
  }
  await writeFile(path.resolve(root, 'es/style.css'), await compileStyles(fullStyleImports, 'src/style/react-entry.less'))
  await writeFile(path.resolve(root, 'es/style.d.ts'), 'export {};\n')
  console.log('React JS, declarations, full and per-component CSS built')
}

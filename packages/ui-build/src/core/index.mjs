import less from 'less'
import path from 'node:path'

export function libraryEntries(components) {
  if (
    !Array.isArray(components) ||
    !components.length ||
    components.some((name) => typeof name !== 'string' || name.split('/').some((segment) => !/^[a-z][a-z0-9-]*$/.test(segment)))
  ) {
    throw new Error('Expected component directory names')
  }
  return {
    index: 'src/index.ts',
    ...Object.fromEntries(components.map((name) => [`${name}/index`, `src/${name}/index.ts`])),
  }
}

export async function compileLessImports(imports, filename, root = process.cwd()) {
  const { css } = await less.render(imports.map((file) => `@import ${JSON.stringify(file)};`).join('\n'), {
    filename: path.resolve(root, filename),
    javascriptEnabled: true,
  })
  return css
}

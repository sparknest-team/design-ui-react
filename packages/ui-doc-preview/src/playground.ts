export interface PlaygroundLibrary {
  name: string
  version: string
  iconsName?: string
  iconsVersion?: string
  resolverName?: string
  resolverPackage?: string
  resolverVersion?: string
  reactVersion?: string
  demoDependencies?: Record<string, string>
}

export interface PlaygroundSource {
  projectPath: string
  sourceCode: string
}

export function createPlaygroundProject(sources: PlaygroundSource[], library: PlaygroundLibrary, english: boolean) {
  if (!sources.length) throw new Error('Expected at least one demo source')
  const files: Record<string, string> = {}
  const entry = sources[0].projectPath
  const iconsPackage = library.iconsName ?? library.name.replace(/\/ui-react$/, '/icons-react')
  const locale = english ? 'en-US' : 'zh-CN'
  const merged = sources.map((item) => item.sourceCode).join('\n')
  const reactVersion = library.reactVersion ?? '^19.2.0'

  for (const item of sources) files[item.projectPath] = item.sourceCode

  const dependencies: Record<string, string> = {
    react: reactVersion,
    'react-dom': reactVersion,
    [library.name]: library.version,
    [iconsPackage]: library.iconsVersion ?? library.version,
  }
  for (const [name, version] of Object.entries(library.demoDependencies ?? {})) {
    if (merged.includes(`'${name}`) || merged.includes(`"${name}`)) dependencies[name] = version
  }
  if (library.resolverPackage && library.resolverName) {
    dependencies[library.resolverPackage] = library.resolverVersion ?? library.version
  }

  const devDependencies: Record<string, string> = {
    vite: '^8.3.8',
    '@vitejs/plugin-react': '^6.0.0',
    '@types/react': '^19.2.2',
    '@types/react-dom': '^19.2.2',
    typescript: '^5.8.0',
  }
  if (library.resolverPackage && library.resolverName) {
    devDependencies['unplugin-auto-import'] = '^21.1.0'
  }

  const resolverImport =
    library.resolverPackage && library.resolverName
      ? `import AutoImport from 'unplugin-auto-import/vite'\nimport { ${library.resolverName} } from '${library.resolverPackage}'\n`
      : ''
  const resolverPlugin =
    library.resolverName ? `AutoImport({ resolvers: [${library.resolverName}()], include: [/\\.tsx$/], dts: false }), ` : ''

  files['main.tsx'] = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '${library.name}/style.css'
import '${iconsPackage}/style.css'
import Demo from ${JSON.stringify('./' + entry.replace(/\.tsx$/, ''))}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
)
`
  files['index.html'] = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>`
  files['vite.config.ts'] = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
${resolverImport}
export default defineConfig({
  plugins: [${resolverPlugin}react()],
})
`
  files['package.json'] = JSON.stringify(
    {
      name: 'component-demo-react',
      private: true,
      type: 'module',
      scripts: { dev: 'vite --host 0.0.0.0', build: 'vite build' },
      dependencies,
      devDependencies,
    },
    null,
    2,
  )

  return { files, entry }
}

export function openPlayground(sources: PlaygroundSource[], library: PlaygroundLibrary, english: boolean) {
  const tab = window.open('about:blank', '_blank')
  if (!tab) throw new Error('Popup blocked')
  tab.opener = null
  try {
    const { files, entry } = createPlaygroundProject(sources, library, english)
    const doc = tab.document
    doc.body.textContent = english ? 'Loading playground…' : '正在打开在线示例…'
    const form = doc.createElement('form')
    form.method = 'post'
    form.action = 'https://stackblitz.com/run?startScript=dev&file=' + encodeURIComponent(entry)
    const fields: Record<string, string> = {
      'project[title]': `${library.name} · ${entry.split('/').pop()}`,
      'project[description]': `${library.name} React demo`,
      'project[template]': 'node',
    }
    for (const [name, code] of Object.entries(files)) fields[`project[files][${name}]`] = code
    for (const [name, value] of Object.entries(fields)) {
      const input = doc.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = value
      form.append(input)
    }
    doc.body.append(form)
    form.submit()
  } catch (error) {
    tab.close()
    throw error
  }
}

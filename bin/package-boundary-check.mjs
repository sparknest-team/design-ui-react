import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const framework = 'react'
const internalScope = /^@(cedar-design|maple-design|sparknest)\//
const opposite = framework === 'vue' ? /^(react(?:-dom)?(?:\/|$)|@types\/react(?:-dom)?(?:\/|$)|@vitejs\/plugin-react(?:-|$))/ : /^(vue(?:-router|press)?(?:\/|$)|@vue(?:use)?\/|@types\/vue(?:\/|$)|@vitejs\/plugin-vue(?:-|$)|@vuepress\/|unplugin-vue-components(?:\/|$))/
const ownName = name => internalScope.test(name) ? name.split('/').slice(0,2).join('/') : name
function readJson(path) { return JSON.parse(readFileSync(path, 'utf8')) }
export function validatePackageName(name, where) {
  if (typeof name !== 'string' || !name.endsWith(`-${framework}`)) throw new Error(`${where}: package name must identify ${framework}: ${name}`)
}
export function validateDependency(name, where) {
  if (opposite.test(name)) throw new Error(`${where}: cross-framework dependency ${name}`)
  if (internalScope.test(name) && !ownName(name).endsWith(`-${framework}`)) throw new Error(`${where}: internal dependency must end in -${framework}: ${name}`)
}
export function auditPackages(root) {
  const packages = [resolve(root,'package.json'), ...readdirSync(resolve(root,'packages'), {withFileTypes:true}).filter(item=>item.isDirectory() && existsSync(resolve(root,'packages',item.name,'package.json'))).map(item=>{
    if (/^(cedar|maple)-/.test(item.name)) throw new Error(`Branded package directory: ${item.name}`)
    return resolve(root,'packages',item.name,'package.json')
  })]
  const names = new Set()
  for (const file of packages) {
    const pkg=readJson(file), label=relative(root,file)
    validatePackageName(pkg.name,label)
    if(names.has(pkg.name)) throw new Error(`Duplicate package name: ${pkg.name}`)
    names.add(pkg.name)
    for(const field of ['dependencies','devDependencies','peerDependencies','optionalDependencies']) {
      for(const [name,specifier] of Object.entries(pkg[field]??{})) {
        validateDependency(name,`${label}#${field}`)
        if(internalScope.test(name) && /^(link|file):/.test(specifier)) {
          const target=resolve(dirname(file),specifier.replace(/^(link|file):/,''),'package.json')
          if(!existsSync(target)) throw new Error(`Missing linked package: ${target}`)
          const targetName=readJson(target).name
          if(targetName!==name) throw new Error(`Linked package name mismatch: ${name} -> ${targetName}`)
        }
      }
    }
    for(const name of Object.keys(pkg.pnpm?.overrides??{})) if(internalScope.test(name)) validateDependency(name,`${label}#pnpm.overrides`)
  }
  let sourceCount=0
  const skipped=new Set(['node_modules','.git','.maple','.cache','.temp','dist','es','lib','umd','types','coverage','artifacts'])
  function walk(folder) {
    if(!existsSync(folder) || /^packages\/(?:ui|ui-playground)\/site(?:\/|$)/.test(relative(root,folder))) return
    for(const entry of readdirSync(folder,{withFileTypes:true})) {
      const file=resolve(folder,entry.name)
      if(entry.isDirectory()) { if(!skipped.has(entry.name) && entry.name!=='__tests__') walk(file);continue }
      if(!entry.isFile() || !/\.(?:[cm]?[jt]sx?|vue)$/.test(entry.name) || /\.(?:test|spec)\./.test(entry.name)) continue
      const text=readFileSync(file,'utf8');sourceCount++
      // Inspect actual import/export/require statements, not design prose or historical provenance.
      const statements=text.matchAll(/(?:^|\n)\s*(?:import\s+(?:[^;\n]*?\s+from\s*)?|export\s+[^;\n]*?\s+from\s*|(?:const|let)\s+[^=\n]+?=\s*(?:await\s+)?(?:import|require)\s*\()\s*['"]([^'"\n]+)['"]/g)
      for(const match of statements) {
        const name=match[1]
        validateDependency(name,relative(root,file))
        if(framework==='react' && /(?:^|\/)(?:design-ui|cedar-design-web|maple-design-mobile)(?:\/|$)/.test(name)) throw new Error(`${relative(root,file)}: Vue repository import ${name}`)
        if(framework==='vue' && /(?:cedar-design-web-react|maple-design-mobile-react)(?:\/|$)/.test(name)) throw new Error(`${relative(root,file)}: React repository import ${name}`)
      }
    }
  }
  for (const folder of ['packages', 'scripts', 'bin', 'browser']) walk(resolve(root,folder))
  console.log(`${framework}: ${packages.length} package manifests and ${sourceCount} authored modules passed naming/framework boundaries`)
  return {packages:packages.length,sourceCount}
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) auditPackages(resolve(process.argv[2]??process.cwd()))

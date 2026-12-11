import { createReferenceCatalog as createBaseCatalog } from './core/catalog.mjs'

export function createReferenceCatalog(sites, options = {}) {
  return createBaseCatalog(sites, {
    frameworkLabel: 'React',
    packageSuffix: '-react',
    exampleExtensions: ['.tsx'],
    ...options,
  })
}

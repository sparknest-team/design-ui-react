export function validateTheme({ prefix, tokens }) {
  if (!/^[a-z][a-z0-9-]*$/.test(prefix ?? '')) throw new Error('Invalid CSS variable prefix')
  if (!tokens || typeof tokens !== 'object' || Array.isArray(tokens)) throw new Error('Expected token map')
  for (const [key, value] of Object.entries(tokens)) {
    if (!/^[a-z][a-z0-9-]*$/.test(key) || typeof value !== 'string' || !value.trim() || /[{};<>]|\/\*/.test(value)) {
      throw new Error(`Invalid theme token: ${key}`)
    }
  }
  return { prefix, tokens: { ...tokens } }
}

export function toCssVariables(theme) {
  const { prefix, tokens } = validateTheme(theme)
  return Object.fromEntries(Object.entries(tokens).map(([key, value]) => [`--${prefix}-${key}`, value]))
}

export function themeStylesheet(theme, selector = ':root') {
  if (!/^(?::root|\.[a-zA-Z][\w-]*|\[data-theme="[\w-]+"\])$/.test(selector)) {
    throw new Error('Invalid theme selector')
  }
  return `${selector} {\n${Object.entries(toCssVariables(theme))
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n')}\n}\n`
}

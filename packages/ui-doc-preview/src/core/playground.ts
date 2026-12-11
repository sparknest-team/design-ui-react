export function pickDemoDependencies(
  sourceCode: string,
  demoDependencies: Record<string, string> = {},
): Record<string, string> {
  const resolved: Record<string, string> = {}
  for (const [name, version] of Object.entries(demoDependencies)) {
    if (sourceCode.includes(`'${name}`) || sourceCode.includes(`"${name}`)) {
      resolved[name] = version
    }
  }
  return resolved
}

export function submitStackBlitzProject(
  tab: Window,
  {
    files,
    entry,
    title,
    description,
  }: { files: Record<string, string>; entry: string; title: string; description: string },
) {
  const doc = tab.document
  const form = doc.createElement('form')
  form.method = 'post'
  form.action = 'https://stackblitz.com/run?startScript=dev&file=' + encodeURIComponent(entry)
  const fields: Record<string, string> = {
    'project[title]': title,
    'project[description]': description,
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
}

import { useMemo, useState, type ComponentType } from 'react'
import {
  initialReviewValue,
  parseReviewValue,
  summarizeReviewEvent,
  type ReviewConfig,
  type ReviewField,
} from '../core/review-state'
import { reviewTopics } from '../core/review-topics'

export interface ReviewCase {
  name: string
  label: string
  component: ComponentType<{ onReviewReset?: () => void }>
}

export function ReviewSuite({ cases }: { cases: ReviewCase[] }) {
  const [selected, setSelected] = useState(cases[0]?.name ?? '')
  const [revision, setRevision] = useState(0)
  const active = cases.find((item) => item.name === selected) ?? cases[0]
  const ActiveComponent = active?.component
  return (
    <div className="dsr-review-suite">
      <select
        aria-label="审查对象与场景 / Review target and scenario"
        value={active?.name ?? ''}
        onChange={(event) => setSelected(event.target.value)}
      >
        {cases.map((item) => (
          <option key={item.name} value={item.name}>
            {item.label}
          </option>
        ))}
      </select>
      {ActiveComponent && (
        <ActiveComponent key={`${active.name}:${revision}`} onReviewReset={() => setRevision((count) => count + 1)} />
      )}
    </div>
  )
}

export function ReviewSlot({
  name,
  context,
  record,
}: {
  name: string
  context?: Record<string, unknown> | unknown
  record?: (name: string, args: unknown[]) => void
}) {
  const scope = useMemo<Record<string, unknown>>(
    () =>
      context && typeof context === 'object' && !Array.isArray(context)
        ? (context as Record<string, unknown>)
        : context === undefined
          ? {}
          : { value: context },
    [context],
  )
  const actions = Object.keys(scope).filter((key) => typeof scope[key] === 'function')
  const [argsText, setArgsText] = useState('[]')
  const [result, setResult] = useState('')
  const label = String(scope.label ?? scope.title ?? scope.value ?? scope.name ?? name)

  async function invoke(action: string) {
    try {
      const parsed = JSON.parse(argsText) as unknown
      if (!Array.isArray(parsed)) throw new Error('参数必须为数组 / Expected an array')
      record?.(`slot:${name}.${action}`, parsed)
      const fn = scope[action] as (...args: unknown[]) => unknown
      setResult(summarizeReviewEvent([await fn(...parsed)]))
    } catch (error) {
      setResult(String(error))
    }
  }

  return (
    <div className="dsr-review-slot">
      <span className="dsr-review-tag">{label}</span>
      {Object.keys(scope).length > 0 && (
        <details>
          <summary>{`插槽参数 / Scope: ${name}`}</summary>
          <pre>{summarizeReviewEvent([scope])}</pre>
          {actions.length > 0 && (
            <div className="dsr-review-slot-actions">
              <input
                aria-label={`${name} JSON arguments`}
                value={argsText}
                onChange={(event) => setArgsText(event.target.value)}
              />
              {actions.map((action) => (
                <button key={action} type="button" onClick={() => void invoke(action)}>
                  {action}
                </button>
              ))}
              {result && <pre role="status">{result}</pre>}
            </div>
          )}
        </details>
      )}
    </div>
  )
}

export interface ReviewPanelRenderContext {
  props: Record<string, unknown>
  enabledSlots: Record<string, boolean>
  recordEvent: (name: string, ...args: unknown[]) => void
}

export function ReviewPanel({
  config,
  instance,
  onReset,
  children,
}: {
  config: ReviewConfig
  instance?: Record<string, unknown> | null
  onReset?: () => void
  children: (ctx: ReviewPanelRenderContext) => React.ReactNode
}) {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({})
  const [rawValues, setRawValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(config.fields.map((field) => [field.name, initialReviewValue(field)])),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [enabledSlots, setEnabledSlots] = useState<Record<string, boolean>>(() => ({ ...config.slotDefaults }))
  const [events, setEvents] = useState<string[]>([])
  const [methodOutput, setMethodOutput] = useState('')
  const topics = useMemo(() => reviewTopics(config.fields), [config.fields])

  const resolvedProps = useMemo(() => {
    const props: Record<string, unknown> = {}
    for (const field of config.fields) {
      if (!enabled[field.name]) continue
      try {
        props[field.name] = parseReviewValue(field, rawValues[field.name])
      } catch {
        // Keep previous valid props until parsing succeeds.
      }
    }
    return props
  }, [config.fields, enabled, rawValues])

  function updateField(field: ReviewField, value: unknown) {
    setRawValues((prev) => ({ ...prev, [field.name]: value }))
    try {
      parseReviewValue(field, value)
      setErrors((prev) => ({ ...prev, [field.name]: '' }))
      setEnabled((prev) => ({ ...prev, [field.name]: true }))
    } catch (error) {
      setErrors((prev) => ({ ...prev, [field.name]: String(error) }))
    }
  }

  function recordEvent(name: string, ...args: unknown[]) {
    setEvents((prev) => [`${name}: ${summarizeReviewEvent(args)}`, ...prev].slice(0, 20))
  }

  function resetAll() {
    setEnabled({})
    setErrors({})
    setRawValues(Object.fromEntries(config.fields.map((field) => [field.name, initialReviewValue(field)])))
    setEnabledSlots({ ...config.slotDefaults })
    setEvents([])
    setMethodOutput('')
    onReset?.()
  }

  async function callMethod(name: string) {
    const fn = instance?.[name]
    if (typeof fn !== 'function') {
      setMethodOutput(`${name}: [Unavailable method]`)
      return
    }
    try {
      const result = await (fn as () => unknown)()
      setMethodOutput(`${name} -> ${summarizeReviewEvent([result])}`)
    } catch (error) {
      setMethodOutput(`${name}: ${String(error)}`)
    }
  }

  return (
    <div className="dsr-review-panel">
      <div className="dsr-review-preview">{children({ props: resolvedProps, enabledSlots, recordEvent })}</div>
      <div className="dsr-review-controls">
        <div className="dsr-review-toolbar">
          <strong>API Review</strong>
          <button type="button" onClick={resetAll}>
            重置 / Reset
          </button>
        </div>
        {topics.map((topic) => (
          <details key={topic.name} open>
            <summary>{topic.label}</summary>
            <div className="dsr-review-fields">
              {topic.fields.map((field) => (
                <div key={field.name} className="dsr-review-field">
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(enabled[field.name])}
                      onChange={(event) => setEnabled((prev) => ({ ...prev, [field.name]: event.target.checked }))}
                    />
                    <span>{field.name}</span>
                  </label>
                  {field.kind === 'boolean' ? (
                    <input
                      type="checkbox"
                      aria-label={field.name}
                      checked={Boolean(rawValues[field.name])}
                      onChange={(event) => updateField(field, event.target.checked)}
                    />
                  ) : field.kind === 'enum' && field.options?.length ? (
                    <select
                      aria-label={field.name}
                      value={String(rawValues[field.name] ?? '')}
                      onChange={(event) => updateField(field, event.target.value)}
                    >
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      aria-label={field.name}
                      value={String(rawValues[field.name] ?? '')}
                      onChange={(event) => updateField(field, event.target.value)}
                    />
                  )}
                  {errors[field.name] && <span role="alert">{errors[field.name]}</span>}
                </div>
              ))}
            </div>
          </details>
        ))}
        {(config.slotNames?.length ?? 0) > 0 && (
          <div className="dsr-review-slots">
            <strong>插槽 / Slots</strong>
            {config.slotNames?.map((slot) => (
              <label key={slot}>
                <input
                  type="checkbox"
                  checked={Boolean(enabledSlots[slot])}
                  onChange={(event) => setEnabledSlots((prev) => ({ ...prev, [slot]: event.target.checked }))}
                />
                <span>{slot}</span>
              </label>
            ))}
          </div>
        )}
        {(config.methodNames?.length ?? 0) > 0 && (
          <div className="dsr-review-methods">
            <strong>方法 / Methods</strong>
            {config.methodNames?.map((method) => (
              <button key={method} type="button" onClick={() => void callMethod(method)}>
                {method}
              </button>
            ))}
            {methodOutput && <pre role="status">{methodOutput}</pre>}
          </div>
        )}
        {events.length > 0 && (
          <div className="dsr-review-events">
            <strong>事件记录 / Events</strong>
            <pre>{events.join('\n')}</pre>
          </div>
        )}
      </div>
    </div>
  )
}

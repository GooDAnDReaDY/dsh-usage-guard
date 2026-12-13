// lib/patch.js
// How the patch intercepts usage samples before state reduction.
//
// Two registry shapes exist in the wild:
//   * 0.2.x — `ctx.sessionProjections.registrations`: a Map whose entries hold a sanitized copy
//     of the registered definition and call `apply` on that copy, so the copy is patched in place.
//   * 0.3.x — `ctx.sessionProjections.register(definition)`: the public API (#65). It forwards the
//     original definition (including `apply`) to `ctx.sessionData.register()` and keeps an erased
//     copy for the view layer, so wrapping the definition before registration covers every consumer.
//
// The `register` path is preferred when present; the map hook stays for 0.2.x profiles. When neither
// shape is available the caller warns instead of silently doing nothing (#65).

/** Marker on patched functions to prevent double wrapping. */
export const PATCHED = Symbol.for('dsh-usage-guard.patched')

/**
 * Detects which registry shape the host exposes.
 *
 * @param registry - `sessionProjections` service instance.
 * @returns {'register' | 'registrations' | 'none'}
 */
export function detectRegistryShape(registry) {
  if (!registry || typeof registry !== 'object') return 'none'
  // 0.2.x keeps both members; the map is the path that actually intercepts core projections there.
  const map = registry.registrations
  if (map && typeof map.set === 'function' && typeof map.values === 'function') return 'registrations'
  if (typeof registry.register === 'function') return 'register'
  return 'none'
}

/**
 * Wrap the apply method of a registry definition, preserving `this` context.
 *
 * @param def - Projection definition entry.
 * @param guard - Event sanitizer function.
 * @returns A definition carrying the wrapped `apply` (a copy, so the caller's object is untouched).
 */
export function wrapDefinition(definition, guard) {
  if (!definition || typeof definition.apply !== 'function' || definition.apply[PATCHED]) return definition
  const original = definition.apply
  const patched = function (state, event) {
    return original.call(this, state, guard(event))
  }
  patched[PATCHED] = true
  return { ...definition, apply: patched }
}

/**
 * Wrap the apply method of a registry definition in place (0.2.x map entries).
 *
 * @param def - Projection definition entry.
 * @param guard - Event sanitizer function.
 * @returns Cleanup function restoring the original method.
 */
export function wrapApply(def, guard) {
  if (!def || typeof def.apply !== 'function' || def.apply[PATCHED]) return () => {}
  const original = def.apply
  const patched = function (state, event) {
    return original.call(this, state, guard(event))
  }
  patched[PATCHED] = true
  def.apply = patched
  return () => {
    if (def.apply === patched) def.apply = original
  }
}

/**
 * Patch the session projections registry.
 *
 * @param registry - `sessionProjections` service instance.
 * @param guard - Event sanitizer function; receives an event and returns either the same event or a repaired copy.
 * @returns Teardown function that removes all installed hooks in reverse order.
 */
export function patchRegistry(registry, guard, onUnsupported) {
  const shape = detectRegistryShape(registry)
  if (shape === 'none') {
    if (typeof onUnsupported === 'function') onUnsupported()
    return () => {}
  }

  if (shape === 'register') {
    const originalRegister = registry.register
    const patched = function (definition, ...rest) {
      return originalRegister.call(this, wrapDefinition(definition, guard), ...rest)
    }
    patched[PATCHED] = true
    registry.register = patched
    return () => {
      if (registry.register === patched) registry.register = originalRegister
    }
  }

  if (shape === 'registrations') {
    const undo = []
    const map = registry.registrations

    // Wrap entries already registered before this patch
    for (const entry of map.values()) {
      if (entry && entry.def) undo.push(wrapApply(entry.def, guard))
    }

    // Intercept entries registered in the future when inserted into the map
    const originalSet = map.set
    if (!originalSet[PATCHED]) {
      const patched = function (key, value) {
        if (value && value.def) undo.push(wrapApply(value.def, guard))
        return originalSet.call(this, key, value)
      }
      patched[PATCHED] = true
      map.set = patched
      undo.push(() => {
        if (map.set === patched) map.set = originalSet
      })
    }

    return () => {
      for (const step of undo.reverse()) step()
      undo.length = 0
    }
  }

  return () => {}
}

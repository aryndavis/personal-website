// An in-memory stand-in for the Netlify Blobs store the texting webhook uses (netlify/functions/sms.ts).
// Like the real one, every write gets a new version, conditional writes only land on the version they read, and
// every call is a network round trip: it yields before reading or writing, so texts handled at the same moment
// interleave the way they would in production.
const tick = () => new Promise((resolve) => setImmediate(resolve))

/**
 * @param {Map<string, unknown>} [data] the stored values, which a test may read or set directly
 * @param {{ failOn?: string[] }} [options] operations ('get', 'set', 'delete') that throw, like an outage
 */
export function memoryStore(data = new Map(), { failOn = [] } = {}) {
  const versions = new Map()
  let writes = 0
  const fail = (op) => {
    if (failOn.includes(op)) throw new Error(`blob store ${op} failed`)
  }
  const versionOf = (key) => (data.has(key) ? `v${versions.get(key) ?? 0}` : null)
  const write = (key, value) => {
    data.set(key, structuredClone(value))
    versions.set(key, ++writes)
  }
  return {
    data,
    failOn,
    get: async (key) => (await tick(), fail('get'), data.has(key) ? structuredClone(data.get(key)) : null),
    set: async (key, value) => (await tick(), fail('set'), write(key, value)),
    delete: async (key) => (await tick(), fail('delete'), data.delete(key), versions.delete(key)),
    getVersioned: async (key) => (await tick(), fail('get'), data.has(key) ? { value: structuredClone(data.get(key)), version: versionOf(key) } : null),
    setIf: async (key, value, version) => {
      await tick()
      fail('set')
      if (versionOf(key) !== version) return false
      write(key, value)
      return true
    },
  }
}

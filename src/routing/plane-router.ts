import { BOARD, DESIGN_RULES, MOUNTING_HOLES } from "../shared/geometry"

/**
 * Deterministic local router for main-board (negotiated-congestion A*, no network calls).
 *
 * The stock tscircuit router does not converge on this board once inner1 is reserved as a
 * solid ground plane, so this one is plugged in through `autorouter.algorithmFn`:
 *
 *  - inner1 is never routed: every GND pad gets a short stub + through-via into the plane.
 *  - Power nets keep their `nominalTraceWidth`, stay on the 1 oz outer layers, and only
 *    neck down next to their own fine-pitch pads.
 *  - Vias are full-stack and never land in a pad.
 */
const GRID = 0.1
const CLEARANCE = 0.165 // a little over the 0.15 mm rule to absorb grid rounding
const NECK_WIDTH = 0.3
const NECK_RADIUS = 1.6 // neck-down allowed only this close to one of the net's own pads
const VIA_COST = 14
// Signal vias punch 1.0 mm antipads in the plane; prefer spacing that leaves real copper between them.
const PLANE_VIA_PITCH = 1.12
const PLANE_LAYER = "inner1"
const LAYERS = ["top", "inner2", "bottom"] as const
const MAX_PASSES = 24

type Pad = { x: number; y: number; hw: number; hh: number; layers: number[]; net: number }
type Pin = { x: number; y: number; layer: number; pad: Pad | null }
type Wire = { route_type: "wire"; x: number; y: number; width: number; layer: string }
type Via = {
  route_type: "via"
  x: number
  y: number
  from_layer: string
  to_layer: string
  via_diameter: number
  via_hole_diameter: number
}
type Trace = { type: "pcb_trace"; pcb_trace_id: string; connection_name: string; route: (Wire | Via)[] }

export function routeWithGroundPlane(srj: any): Trace[] {
  const NX = Math.round(BOARD.width / GRID) + 1
  const NY = Math.round(BOARD.height / GRID) + 1
  const N = NX * NY
  const X0 = -BOARD.halfWidth
  const Y0 = -BOARD.halfHeight
  const gx = (x: number) => Math.round((x - X0) / GRID)
  const gy = (y: number) => Math.round((y - Y0) / GRID)
  const wx = (c: number) => Number((X0 + (c % NX) * GRID).toFixed(4))
  const wy = (c: number) => Number((Y0 + Math.floor(c / NX) * GRID).toFixed(4))

  const viaR = DESIGN_RULES.viaOuterDiameter / 2
  const conns: any[] = srj.connections
  const widthOf = (c: any) => c.nominalTraceWidth ?? c.width ?? srj.nominalTraceWidth
  // Half-widths that need their own clearance map; the last one is the via land.
  const radii = [...new Set<number>([...conns.map(widthOf), NECK_WIDTH].map((w) => w / 2))].sort((a, b) => a - b)
  if (!radii.includes(viaR)) radii.push(viaR)
  const K = radii.length
  const viaK = radii.indexOf(viaR)
  const neckK = radii.indexOf(NECK_WIDTH / 2)

  // ---- static obstacles: 0 = free, n > 0 = only net n may pass, -1 = blocked -------------
  const stat = radii.map(() => LAYERS.map(() => new Int16Array(N)))
  const noVia = new Uint8Array(N)
  const forRect = (x: number, y: number, hw: number, hh: number, r: number, fn: (c: number) => void) => {
    for (let j = Math.max(0, gy(y - hh - r) - 1); j <= Math.min(NY - 1, gy(y + hh + r) + 1); j++)
      for (let i = Math.max(0, gx(x - hw - r) - 1); i <= Math.min(NX - 1, gx(x + hw + r) + 1); i++) {
        const dx = Math.max(0, Math.abs(X0 + i * GRID - x) - hw)
        const dy = Math.max(0, Math.abs(Y0 + j * GRID - y) - hh)
        if (dx * dx + dy * dy < r * r) fn(j * NX + i)
      }
  }
  const claim = (m: Int16Array, c: number, net: number) => {
    m[c] = m[c] === 0 || m[c] === net ? net : -1
  }

  const netOfId = new Map<string, number>()
  conns.forEach((c, i) => c.pointsToConnect.forEach((p: any) => netOfId.set(p.pcb_port_id, i + 1)))
  const pads: Pad[] = []
  for (const o of srj.obstacles) {
    if (o.isCopperPour) continue
    const layers = LAYERS.map((l, i) => (o.layers.includes(l) ? i : -1)).filter((i) => i >= 0)
    const id = (o.connectedTo ?? []).find((c: string) => netOfId.has(c))
    const turned = Math.abs(((o.ccwRotationDegrees ?? 0) % 180) - 90) < 1
    const hw = (turned ? o.height : o.width) / 2
    const hh = (turned ? o.width : o.height) / 2
    const isCopper = Boolean(o.circuitJsonMetadata?.pcb_smtpad_id || o.circuitJsonMetadata?.pcb_plated_hole_id)
    const pad = { x: o.center.x, y: o.center.y, hw, hh, layers, net: id ? netOfId.get(id)! : -1 }
    if (isCopper || id) pads.push(pad)
    for (const l of layers)
      radii.forEach((r, k) => forRect(pad.x, pad.y, hw, hh, r + CLEARANCE, (c) => claim(stat[k][l], c, pad.net)))
    forRect(pad.x, pad.y, hw, hh, viaR + 0.05, (c) => (noVia[c] = 1))
  }
  // Board edge and screw-head keepouts
  const cr = BOARD.borderRadius
  for (let c = 0; c < N; c++) {
    const x = Math.abs(wx(c))
    const y = Math.abs(wy(c))
    const ex = x - (BOARD.halfWidth - cr)
    const ey = y - (BOARD.halfHeight - cr)
    const edge = ex > 0 && ey > 0 ? cr - Math.hypot(ex, ey) : Math.min(BOARD.halfWidth - x, BOARD.halfHeight - y)
    radii.forEach((r, k) => {
      const hole = MOUNTING_HOLES.some((h) => Math.hypot(wx(c) - h.x, wy(c) - h.y) < h.keepoutDiameter / 2 + r + 0.05)
      if (edge < r + 0.35 || hole) for (const m of stat[k]) m[c] = -1
    })
  }

  // ---- dynamic occupancy: how many *other* nets are too close, per half-width -------------
  const occ = radii.map(() => LAYERS.map(() => new Uint8Array(N)))
  const planeOcc = new Uint8Array(N)
  const hist = LAYERS.map(() => new Float32Array(N))
  const disks = new Map<string, number[]>()
  const disk = (r: number) => {
    const key = r.toFixed(3)
    let d = disks.get(key)
    if (!d) {
      d = []
      const n = Math.ceil(r / GRID)
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) if (Math.hypot(i, j) * GRID < r) d.push(j * NX + i)
      disks.set(key, d)
    }
    return d
  }

  class Net {
    paths: { nodes: number[]; ks: number[]; pins: Pin[] }[] = []
    stamps: Int32Array[] = []
    planeStamp = new Int32Array(0)
    vias: number[] = []
    pins: Pin[] = []
    neck = new Uint8Array(0)
    constructor(public id: number, public name: string, public k: number, public isGnd: boolean, public outerOnly: boolean) {}
  }
  const gndIds = new Set<string>(srj.obstacles.filter((o: any) => o.isCopperPour).flatMap((o: any) => o.connectedTo))
  const nets = conns.map((c, i) => {
    const w = widthOf(c)
    const n = new Net(i + 1, c.name, radii.indexOf(w / 2), gndIds.has(c.name), w >= DESIGN_RULES.v3v3TraceWidth)
    for (const p of c.pointsToConnect) {
      const pad = pads.find((q) => q.net === n.id && Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01) ?? null
      n.pins.push({ x: p.x, y: p.y, layer: LAYERS.indexOf(p.layer ?? p.layers?.[0]), pad })
    }
    if (n.outerOnly || n.isGnd) {
      n.neck = new Uint8Array(N)
      for (const p of n.pins) forRect(p.x, p.y, 0, 0, NECK_RADIUS, (c2) => (n.neck[c2] = 1))
    }
    return n
  })

  const stamp = (net: Net, delta: 1 | -1) => {
    if (delta === 1) {
      const sets = radii.flatMap(() => LAYERS.map(() => new Set<number>()))
      for (const p of net.paths)
        p.nodes.forEach((s, i) => {
          const l = Math.floor(s / N)
          const c = s % N
          const isVia = i > 0 && p.nodes[i - 1] % N === c && p.nodes[i - 1] !== s
          radii.forEach((r, k) => {
            for (const d of disk(radii[p.ks[i]] + CLEARANCE + r)) sets[k * LAYERS.length + l].add(c + d)
            if (isVia)
              LAYERS.forEach((_, vl) => {
                for (const d of disk(viaR + CLEARANCE + r)) sets[k * LAYERS.length + vl].add(c + d)
              })
          })
        })
      net.stamps = sets.map((s) => Int32Array.from([...s].filter((c) => c >= 0 && c < N)))
    }
    net.stamps.forEach((cells, i) => {
      const m = occ[Math.floor(i / LAYERS.length)][i % LAYERS.length]
      for (const c of cells) m[c] += delta
    })
    if (delta === 1 && !net.isGnd) {
      const near = new Set<number>()
      for (const v of net.vias) for (const d of disk(PLANE_VIA_PITCH)) near.add(v + d)
      net.planeStamp = Int32Array.from([...near].filter((c) => c >= 0 && c < N))
    }
    for (const c of net.planeStamp) planeOcc[c] += delta
    if (delta === -1) net.stamps = []
  }

  // ---- A* ---------------------------------------------------------------------------------
  const S = N * LAYERS.length
  const g = new Float32Array(S)
  const seen = new Uint32Array(S)
  const closed = new Uint32Array(S)
  const from = new Int32Array(S)
  const width = new Uint8Array(S)
  const goal = new Uint32Array(S)
  let epoch = 0
  let heapF = new Float32Array(1 << 22)
  let heapS = new Int32Array(1 << 22)
  let size = 0
  const push = (f: number, s: number) => {
    let i = size++
    while (i > 0) {
      const p = (i - 1) >> 1
      if (heapF[p] <= f) break
      heapF[i] = heapF[p]
      heapS[i] = heapS[p]
      i = p
    }
    heapF[i] = f
    heapS[i] = s
  }
  const pop = () => {
    const top = heapS[0]
    const f = heapF[--size]
    const s = heapS[size]
    let i = 0
    for (;;) {
      let c = 2 * i + 1
      if (c >= size) break
      if (c + 1 < size && heapF[c + 1] < heapF[c]) c++
      if (heapF[c] >= f) break
      heapF[i] = heapF[c]
      heapS[i] = heapS[c]
      i = c
    }
    heapF[i] = f
    heapS[i] = s
    return top
  }
  const steps = [
    [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  ].map(([dx, dy]) => ({ d: dy * NX + dx, len: Math.hypot(dx, dy), dx, dy }))
  // Preferred directions keep the 16x16 matrix orderly: rows on top, columns on inner2.
  const bias = (l: number, dx: number, dy: number) => (l === 0 && dy !== 0 ? 1.35 : l === 1 && dx !== 0 ? 1.35 : 1)

  /** Width class usable by `net` at layer/cell (falls back to the neck near its pads), or -1. */
  const usable = (net: Net, l: number, c: number) => {
    const s = stat[net.k][l][c]
    if (s === 0 || s === net.id) return net.k
    if (net.neck.length && net.neck[c] && neckK < net.k) {
      const t = stat[neckK][l][c]
      if (t === 0 || t === net.id) return neckK
    }
    return -1
  }
  const viaOk = (net: Net, c: number) => {
    if (noVia[c]) return false
    for (let l = 0; l < LAYERS.length; l++) {
      const s = stat[viaK][l][c]
      if (s !== 0 && s !== net.id) return false
    }
    const x = wx(c)
    const y = wy(c)
    // Keep same-net drills apart; reusing the very same via is fine.
    return net.vias.every((v) => v === c || Math.hypot(wx(v) - x, wy(v) - y) >= 0.65)
  }
  const padCells = (net: Net, pin: Pin) => {
    const out: number[] = []
    const ls = pin.pad?.layers ?? [pin.layer]
    const hw = Math.max(0, (pin.pad?.hw ?? 0) - 0.08)
    const hh = Math.max(0, (pin.pad?.hh ?? 0) - 0.08)
    forRect(pin.x, pin.y, hw, hh, 1e-3, (c) => {
      for (const l of ls) if (usable(net, l, c) >= 0) out.push(l * N + c)
    })
    if (!out.length) out.push(ls[ls.length - 1] * N + gy(pin.y) * NX + gx(pin.x))
    return out
  }

  /** Cheapest path from `sources` to `targets` (or, for GND, to any legal via). */
  const search = (net: Net, sources: number[], targets: number[], pres: number) => {
    epoch++
    size = 0
    let tx0 = Infinity, tx1 = -Infinity, ty0 = Infinity, ty1 = -Infinity
    for (const t of targets) {
      goal[t] = epoch
      const c = t % N
      const i = c % NX
      const j = (c - i) / NX
      tx0 = Math.min(tx0, i); tx1 = Math.max(tx1, i); ty0 = Math.min(ty0, j); ty1 = Math.max(ty1, j)
    }
    const h = (i: number, j: number) => {
      if (net.isGnd) return 0
      const dx = Math.max(0, tx0 - i, i - tx1)
      const dy = Math.max(0, ty0 - j, j - ty1)
      return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)
    }
    for (const s of sources) {
      const c = s % N
      g[s] = 0
      seen[s] = epoch
      from[s] = -1
      width[s] = Math.max(0, usable(net, (s - c) / N, c))
      push(h(c % NX, Math.floor(c / NX)), s)
    }
    while (size > 0) {
      const s = pop()
      if (closed[s] === epoch) continue
      closed[s] = epoch
      const c = s % N
      const l = (s - c) / N
      const i = c % NX
      const j = (c - i) / NX
      const viaEnd = net.isGnd && from[s] >= 0 && from[s] % N === c
      if (goal[s] === epoch || viaEnd) {
        const nodes: number[] = []
        for (let p = s; p >= 0; p = from[p]) nodes.push(p)
        nodes.reverse()
        return { nodes, ks: nodes.map((n) => width[n]) }
      }
      const relax = (t: number, cost: number, k: number, ti: number, tj: number) => {
        const ng = g[s] + cost
        if (seen[t] === epoch && g[t] <= ng) return
        seen[t] = epoch
        g[t] = ng
        from[t] = s
        width[t] = k
        push(ng + h(ti, tj), t)
      }
      for (const st of steps) {
        const ti = i + st.dx
        const tj = j + st.dy
        if (ti < 0 || tj < 0 || ti >= NX || tj >= NY) continue
        const tc = c + st.d
        const k = usable(net, l, tc)
        if (k < 0) continue
        const cost = st.len * bias(l, st.dx, st.dy) * (1 + hist[l][tc]) + pres * occ[k][l][tc]
        relax(l * N + tc, cost, k, ti, tj)
      }
      if (viaOk(net, c)) {
        let o = 0
        for (let vl = 0; vl < LAYERS.length; vl++) o += occ[viaK][vl][c]
        const crowd = net.isGnd ? 0 : planeOcc[c] + net.vias.filter((v) => v !== c && Math.hypot(wx(v) - wx(c), wy(v) - wy(c)) < PLANE_VIA_PITCH).length
        for (let vl = 0; vl < LAYERS.length; vl++) {
          if (vl === l || (net.outerOnly && vl === 1)) continue
          const k = usable(net, vl, c)
          if (k >= 0) relax(vl * N + c, VIA_COST * (1 + hist[l][c] + 0.25 * crowd) + pres * o * 3, k, i, j)
        }
      }
    }
    return null
  }

  const routeNet = (net: Net, pres: number) => {
    net.paths = []
    net.vias = []
    const add = (r: { nodes: number[]; ks: number[] }, pins: Pin[]) => {
      net.paths.push({ ...r, pins })
      r.nodes.forEach((s, i) => {
        if (i > 0 && r.nodes[i - 1] % N === s % N && !net.vias.includes(s % N)) net.vias.push(s % N)
      })
    }
    if (net.isGnd) {
      for (const pin of net.pins) {
        if (pin.pad && pin.pad.layers.length === LAYERS.length) continue // plated hole already meets the plane
        const r = search(net, padCells(net, pin), [], pres)
        if (!r) throw new Error(`plane-router: no path from GND pad (${pin.x}, ${pin.y}) to the plane`)
        add(r, [pin])
      }
      return
    }
    const done = [net.pins[0]]
    const todo = net.pins.slice(1)
    const dist = (a: Pin, b: Pin) => Math.hypot(a.x - b.x, a.y - b.y)
    while (todo.length) {
      let best = 0
      let bd = Infinity
      let near = done[0]
      todo.forEach((t, i) => {
        for (const d of done) if (dist(t, d) < bd) [bd, best, near] = [dist(t, d), i, d]
      })
      const pin = todo.splice(best, 1)[0]
      // Pad-to-pad, so every trace starts and ends on a real port.
      const sources = done.flatMap((d) => padCells(net, d))
      const r = search(net, sources, padCells(net, pin), pres)
      if (!r) throw new Error(`plane-router: no path on ${net.name} to (${pin.x}, ${pin.y})`)
      const start = done.find((d) => padCells(net, d).includes(r.nodes[0])) ?? near
      add(r, [start, pin])
      done.push(pin)
    }
  }

  // ---- negotiated congestion ---------------------------------------------------------------
  const conflicts = (net: Net, pass: number) => {
    let n = 0
    for (const p of net.paths)
      p.nodes.forEach((s, i) => {
        const c = s % N
        const l = Math.floor(s / N)
        let bad = occ[p.ks[i]][l][c] > 1
        if (i > 0 && p.nodes[i - 1] % N === c) for (let vl = 0; vl < LAYERS.length; vl++) bad ||= occ[viaK][vl][c] > 1
        if (bad) {
          n++
          hist[l][c] += pass < 8 ? 0.6 : 10
        }
      })
    return n
  }
  const span = (n: Net) => {
    const xs = n.pins.map((p) => p.x)
    const ys = n.pins.map((p) => p.y)
    return Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)
  }
  const order = [...nets].sort((a, b) => b.k - a.k || Number(b.isGnd) - Number(a.isGnd) || span(a) - span(b))
  let dirty = order
  let pres = 0.6
  const t0 = Date.now()
  for (let pass = 1; ; pass++) {
    for (const net of dirty) {
      if (net.stamps.length) stamp(net, -1)
      routeNet(net, pres)
      stamp(net, 1)
    }
    const counts = order.map((n) => conflicts(n, pass))
    dirty = order.filter((_, i) => counts[i] > 0)
    const total = counts.reduce((a, b) => a + b, 0)
    console.log(`plane-router pass ${pass}: ${dirty.length} nets in conflict (${total} cells) ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!dirty.length) break
    if (pass >= MAX_PASSES) {
      const where = dirty.map((n) => {
        const s = n.paths.flatMap((p) => p.nodes.filter((q, i) => occ[p.ks[i]][Math.floor(q / N)][q % N] > 1))[0] ?? 0
        return `${n.name} near (${wx(s % N)}, ${wy(s % N)}) ${LAYERS[Math.floor(s / N)]}`
      })
      throw new Error(`plane-router: unresolved conflicts: ${where.join("; ")}`)
    }
    pres = Math.min(pres * 1.5, 60)
  }

  // ---- emit --------------------------------------------------------------------------------
  const out: Trace[] = []
  for (const net of nets)
    net.paths.forEach((p, pi) => {
      const route: (Wire | Via)[] = []
      const wire = (x: number, y: number, l: number, k: number) =>
        route.push({ route_type: "wire", x, y, width: Number((radii[k] * 2).toFixed(3)), layer: LAYERS[l] })
      const n = p.nodes
      const joins = (i: number, m: number) => m >= 0 && m < n.length && Math.floor(n[m] / N) === Math.floor(n[i] / N)
      // Width per node, narrowed one node early so that every width change happens where both widths fit.
      const wn = p.ks.map((k, i) => Math.min(k, ...[i - 1, i + 1].filter((m) => joins(i, m)).map((m) => p.ks[m])))
      const first = p.pins[0]
      wire(first.x, first.y, Math.floor(n[0] / N), wn[0])
      n.forEach((s, i) => {
        const c = s % N
        const l = Math.floor(s / N)
        const prev = n[i - 1]
        const next = n[i + 1]
        if (prev !== undefined && prev % N === c) {
          const gndDrop = net.isGnd && next === undefined
          route.push({
            route_type: "via", x: wx(c), y: wy(c),
            from_layer: LAYERS[Math.floor(prev / N)], to_layer: gndDrop ? PLANE_LAYER : LAYERS[l],
            via_diameter: DESIGN_RULES.viaOuterDiameter, via_hole_diameter: DESIGN_RULES.viaHoleDiameter,
          })
          if (gndDrop) return
          wire(wx(c), wy(c), l, wn[i])
          return
        }
        const corner = !(joins(i, i - 1) && joins(i, i + 1) && next - s === s - prev)
        const step = (joins(i, i - 1) && wn[i] !== wn[i - 1]) || (joins(i, i + 1) && wn[i] !== wn[i + 1])
        if (corner || step) wire(wx(c), wy(c), l, wn[i])
      })
      const last = p.pins[1]
      if (last) wire(last.x, last.y, Math.floor(n[n.length - 1] / N), wn[n.length - 1])
      const clean = route.filter((r, i) => {
        const q = route[i - 1]
        return !(q && q.route_type === "wire" && r.route_type === "wire" && q.x === r.x && q.y === r.y && q.layer === r.layer && q.width === r.width)
      })
      out.push({ type: "pcb_trace", pcb_trace_id: `${net.name}_${pi}`, connection_name: net.name, route: clean })
    })
  return out
}

/** Adapter for tscircuit's `autorouter={{ local: true, algorithmFn }}` hook. */
export async function createPlaneRouter(input: any): Promise<any> {
  const on: Record<string, ((e: any) => void)[]> = { complete: [], error: [], progress: [] }
  const router = {
    input,
    isRouting: false,
    on: (event: string, cb: (e: any) => void) => void on[event]?.push(cb),
    stop: () => {},
    solveSync: () => routeWithGroundPlane(input),
    start() {
      router.isRouting = true
      setTimeout(() => {
        try {
          const traces = routeWithGroundPlane(input)
          on.complete.forEach((cb) => cb({ type: "complete", traces }))
        } catch (error) {
          on.error.forEach((cb) => cb({ type: "error", error }))
        } finally {
          router.isRouting = false
        }
      }, 0)
    },
  }
  return router
}

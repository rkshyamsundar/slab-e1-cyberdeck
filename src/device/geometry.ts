import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

// These rows follow the actual cap widths and the 13/13/12/11/7 layout.
// The unlabeled model has no dedicated Quote, Slash, or ArrowUp cap.
const codes = [
  ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'],
  ['Tab', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  ['CapsLock', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Enter'],
  ['ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'ShiftRight'],
  ['ControlLeft', 'MetaLeft', 'AltLeft', 'Space', 'ArrowLeft', 'ArrowDown', 'ArrowRight'],
]

export function applyScreenUVs(geometry: BufferGeometry) {
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  const position = geometry.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = (position.getX(i) - min.x) / (max.x - min.x)
    uv[i * 2 + 1] = (position.getY(i) - min.y) / (max.y - min.y)
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
}

type Part = {
  vertices: number[]
  center: Vector3
  size: Vector3
}

export function splitKeyboard(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const index = geometry.index
  const parents: number[] = []
  const welded = new Map<string, number>()
  const ids = Array.from({ length: position.count }, (_, i) => {
    const hash = [position.getX(i), position.getY(i), position.getZ(i)].map(v => Math.round(v * 1e6)).join(',')
    let id = welded.get(hash)
    if (id === undefined) {
      id = parents.length
      parents.push(id)
      welded.set(hash, id)
    }
    return id
  })
  function root(id: number) {
    while (parents[id] !== id) {
      parents[id] = parents[parents[id]]
      id = parents[id]
    }
    return id
  }
  const vertex = (i: number) => index ? index.getX(i) : i
  const count = index?.count ?? position.count
  for (let i = 0; i < count; i += 3) {
    const a = root(ids[vertex(i)])
    parents[root(ids[vertex(i + 1)])] = a
    parents[root(ids[vertex(i + 2)])] = a
  }
  const components = new Map<number, number[]>()
  for (let i = 0; i < count; i++) {
    const v = vertex(i)
    const id = root(ids[v])
    if (!components.has(id)) components.set(id, [])
    components.get(id)!.push(v)
  }

  const point = new Vector3()
  const parts: Part[] = Array.from(components.values(), vertices => {
    const min = new Vector3(Infinity, Infinity, Infinity)
    const max = new Vector3(-Infinity, -Infinity, -Infinity)
    for (const v of vertices) {
      point.fromBufferAttribute(position, v)
      min.min(point)
      max.max(point)
    }
    return { vertices, center: min.clone().lerp(max, .5), size: max.sub(min) }
  })

  // The three detached, narrow homing marks belong to their caps (not a sixth row).
  const caps = parts.filter(part => part.size.x >= .004)
  for (const mark of parts.filter(part => part.size.x < .004)) {
    const cap = caps.find(part =>
      Math.abs(mark.center.x - part.center.x) + mark.size.x / 2 <= part.size.x / 2 &&
      Math.abs(mark.center.y - part.center.y) + mark.size.y / 2 <= part.size.y / 2,
    )
    if (!cap) throw new Error('A keyboard detail could not be matched to its cap.')
    cap.vertices.push(...mark.vertices)
  }

  const rows: Part[][] = []
  for (const part of caps.sort((a, b) => b.center.y - a.center.y)) {
    const row = rows.at(-1)
    if (!row || Math.abs(row[0].center.y - part.center.y) > .003) rows.push([part])
    else row.push(part)
  }
  console.info('[SLAB] Key caps per row:', rows.map(row => row.length).join(' / '))
  if (rows.length !== codes.length || rows.some((row, i) => row.length !== codes[i].length)) {
    throw new Error('The keyboard topology does not match the code map.')
  }

  return rows.flatMap((row, r) => row.sort((a, b) => a.center.x - b.center.x).map((part, c) => {
    const positions: number[] = []
    const normals: number[] = []
    for (const v of part.vertices) {
      point.fromBufferAttribute(position, v).sub(part.center)
      positions.push(point.x, point.y, point.z)
      if (normal) {
        point.fromBufferAttribute(normal, v)
        normals.push(point.x, point.y, point.z)
      }
    }
    const cap = new BufferGeometry()
    cap.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    if (normal) cap.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
    else cap.computeVertexNormals()
    return { code: codes[r][c], center: part.center, geometry: cap }
  }))
}

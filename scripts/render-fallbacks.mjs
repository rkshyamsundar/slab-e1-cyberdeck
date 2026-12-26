// Run with `node --experimental-strip-types scripts/render-fallbacks.mjs`.
// Requires Python Pillow for antialiasing and WebP encoding. No GPU or browser needed.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { EdgesGeometry, Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { finishes } from '../src/device/finishes.ts'
import { posterPose } from '../src/device/pose.ts'

const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('public/models/slab.glb')).buffer, '')
scene.updateMatrixWorld()
const rotation = new Matrix4().makeRotationFromEuler(new Euler(
  ...[posterPose.tilt, posterPose.yaw, posterPose.roll].map(MathUtils.degToRad), 'ZYX',
))
const light = new Vector3(-.3, .42, .855).normalize()
const meshes = []
scene.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh) })

function rasterize(outWidth, outHeight, name) {
  const w = outWidth * 2, h = outHeight * 2
  const pixels = new Uint8Array(w * h * 4)
  const depth = new Float32Array(w * h).fill(-Infinity)
  const density = w / .228
  const project = (attribute, index, matrix) => {
    const p = new Vector3().fromBufferAttribute(attribute, index).applyMatrix4(matrix)
    return { x: w / 2 + (p.x + .004) * density, y: h / 2 - (p.y + .005) * density, z: p.z }
  }
  function put(x, y, z, rgb, alpha = 255) {
    if (x < 0 || x >= w || y < 0 || y >= h) return
    const index = y * w + x
    if (z < depth[index]) return
    depth[index] = z
    pixels[index * 4] = rgb >> 16
    pixels[index * 4 + 1] = rgb >> 8 & 255
    pixels[index * 4 + 2] = rgb & 255
    pixels[index * 4 + 3] = alpha
  }
  const edge = (a, b, x, y) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)
  function triangle(a, b, c, rgb, alpha) {
    const area = edge(a, b, c.x, c.y)
    if (Math.abs(area) < 1e-6) return
    const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
    const right = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
    const top = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
    const bottom = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)))
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const u = edge(b, c, x + .5, y + .5) / area
        const v = edge(c, a, x + .5, y + .5) / area
        const p = 1 - u - v
        if (u >= 0 && v >= 0 && p >= 0) put(x, y, a.z * u + b.z * v + c.z * p, rgb, alpha)
      }
    }
  }
  const outlines = []
  for (const mesh of meshes) {
    const matrix = rotation.clone().multiply(mesh.matrixWorld)
    const { position, normal } = mesh.geometry.attributes
    const indices = mesh.geometry.index
    const vertex = i => indices?.getX(i) ?? i
    const points = Array.from({ length: position.count }, (_, i) => project(position, i, matrix))
    const palette = finishes[mesh.name] ?? finishes.ChassisBody
    const count = indices?.count ?? position.count
    for (let i = 0; i < count; i += 3) {
      const a = points[vertex(i)], b = points[vertex(i + 1)], c = points[vertex(i + 2)]
      if (mesh.name === 'ChassisBody') {
        const offset = p => ({ x: p.x - .005 * density, y: p.y + .007 * density, z: -.22 })
        triangle(offset(a), offset(b), offset(c), 0x5b584e, 77)
      }
      const facing = new Vector3().fromBufferAttribute(normal, vertex(i)).dot(light)
      const rgb = mesh.name === 'EInkScreen' ? 0xc7c4b8 : palette[facing >= .73 ? 2 : facing >= .22 ? 1 : 0]
      triangle(a, b, c, rgb)
    }
    if (mesh.name !== 'EInkScreen') {
      const edges = new EdgesGeometry(mesh.geometry, mesh.name === 'CornerScrews' ? 68 : 32)
      const lines = edges.attributes.position
      for (let i = 0; i < lines.count; i += 2) outlines.push([project(lines, i, matrix), project(lines, i + 1, matrix)])
      edges.dispose()
    }
  }
  for (const [a, b] of outlines) {
    const samples = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2)
    for (let i = 0; i <= samples; i++) {
      const t = i / Math.max(1, samples)
      const x = Math.round(MathUtils.lerp(a.x, b.x, t)), y = Math.round(MathUtils.lerp(a.y, b.y, t))
      const z = MathUtils.lerp(a.z, b.z, t) + .00032
      const radius = Math.max(1, Math.round(outWidth / 900))
      for (let dx = -radius; dx <= radius; dx++) for (let dy = -radius; dy <= radius; dy++) {
        if (dx * dx + dy * dy <= radius * radius) put(x + dx, y + dy, z, 0x302e29)
      }
    }
  }
  const python = 'from PIL import Image\nimport sys\nw,h=map(int,sys.argv[1:3]); image=Image.frombytes("RGBA",(w,h),sys.stdin.buffer.read()); image.resize((w//2,h//2),Image.Resampling.LANCZOS).save(sys.argv[3], "WEBP", quality=92, method=6)'
  const file = `public/images/fallback-${name}.webp`
  let converted = spawnSync('python3', ['-c', python, w, h, file], { input: pixels, stdio: ['pipe', 'inherit', 'inherit'] })
  if (converted.status !== 0) converted = spawnSync('python', ['-c', python, w, h, file], { input: pixels, stdio: ['pipe', 'inherit', 'inherit'] })
  if (converted.status !== 0) throw converted.error ?? new Error(`WebP encoding failed: ${file}`)
  console.log(`${file} · ${outWidth} × ${outHeight}`)
}

rasterize(1320, 970, 'desktop')
rasterize(660, 485, 'mobile')

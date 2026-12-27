import {
  BufferGeometry, CanvasTexture, EdgesGeometry, Float32BufferAttribute, Group, LineBasicNodeMaterial,
  LineSegments, MathUtils, Mesh, MeshBasicNodeMaterial, OrthographicCamera, Scene, Vector3, WebGPURenderer,
} from 'three/webgpu'
import { color, float, mix, mx_noise_float, normalLocal, sin, smoothstep, step, texture, uniform, uv, vec2, vec3 } from 'three/tsl'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { applyScreenUVs, splitKeyboard } from './geometry'
import { posterPose, type Pose } from './pose'
import { finishes } from './finishes'
import type { ScreenContent } from '../terminal'

function steppedMaterial([dark, middle, light]: [number, number, number], tint?: ReturnType<typeof uniform<number>>) {
  const material = new MeshBasicNodeMaterial()
  const facing = normalLocal.dot(vec3(-.3, .42, .855).normalize())
  const base = mix(mix(color(dark), color(middle), step(.22, facing)), color(light), step(.73, facing))
  material.colorNode = tint ? mix(base, color(0x3d3b36), tint) : base
  return material
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sample = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
  return (x: number) => {
    let lo = 0
    let hi = 1
    let t = x
    for (let i = 0; i < 12; i++) {
      t = (lo + hi) / 2
      if (sample(t, x1, x2) < x) lo = t
      else hi = t
    }
    return sample(t, y1, y2)
  }
}
const pressEase = cubicBezier(.2, .9, .3, 1)
const PRESS = { down: 50, up: 55, hold: 70 }

export type Anchors = Record<'screen' | 'keys' | 'ports' | 'edge', [number, number]>
export type Framing = Record<'poster' | 'terminal', [number, number, number, number]>

const anchorPoints: Record<keyof Anchors, [number, number, number]> = {
  screen: [.008, .026, .008],
  keys: [-.02, -.042, .013],
  ports: [-.081, .03, 0],
  edge: [.05, -.071, .007],
}

function createScreen() {
  const surface = document.createElement('canvas')
  surface.width = 1048
  surface.height = 488
  const ctx = surface.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 1048, 488)
  const map = new CanvasTexture(surface)
  const glow = uniform(0)
  const refresh = uniform(0)
  const material = new MeshBasicNodeMaterial()
  const point = uv()
  const ink = float(1).sub(texture(map, point).r)
  const halo = float(2).sub(texture(map, point.add(vec2(0, .005))).r.add(texture(map, point.sub(vec2(0, .005))).r)).mul(.155)
  const grain = mx_noise_float(point.mul(vec2(390, 180)), .025)
  const paper = mix(color(0xc7c4b8).add(grain), color(0x23231f), ink)
  const scan = sin(point.y.mul(665)).mul(.055).add(.94)
  const vignette = float(1).sub(smoothstep(.21, .72, point.sub(.5).length()).mul(.17))
  const brightness = ink.add(halo).min(1).mul(scan).mul(vignette)
  const phosphor = color(0x122419).add(color(0x7cff9b).mul(vec3(brightness)))
  material.colorNode = mix(mix(paper, phosphor, glow), color(0x141413), refresh)
  let previous: ScreenContent | undefined
  return {
    material, map,
    write(data: ScreenContent) {
      if (previous?.mode === data.mode && previous.terminal === data.terminal && previous.draft === data.draft) return
      previous = data
      glow.value = data.mode === 'terminal' && data.terminal.theme === 'glow' ? 1 : 0
      refresh.value = data.mode === 'refresh' ? 1 : 0
      if (data.mode === 'refresh') return
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, 1048, 488)
      if (data.mode === 'terminal') {
        ctx.fillStyle = '#000'
        ctx.font = '500 38px "JetBrains Mono", monospace'
        ctx.textBaseline = 'top'
        const lines = data.terminal.lines.flatMap(line => line.match(/.{1,42}/gu) ?? ['']).slice(-9)
        lines.forEach((line, i) => ctx.fillText(line, 32, 22 + i * 44, 984))
        const draft = data.draft.length > 39 ? `…${data.draft.slice(-38)}` : data.draft
        ctx.fillText(`$ ${draft}█`, 32, 22 + lines.length * 44, 984)
      }
      map.needsUpdate = true
    },
  }
}

type Point = { x: number; y: number }
function silhouette(points: Point[]) {
  const sorted = points.sort((a, b) => a.x - b.x || a.y - b.y)
  const half = (ordered: Point[]) => {
    const hull: Point[] = []
    for (const p of ordered) {
      while (hull.length > 1) {
        const a = hull[hull.length - 2]
        const b = hull[hull.length - 1]
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break
        hull.pop()
      }
      hull.push(p)
    }
    return hull.slice(0, -1)
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

export async function createDeviceScene(
  canvas: HTMLCanvasElement,
  { signal, forceWebGL, onLost }: { signal: AbortSignal; forceWebGL: boolean; onLost: () => void },
) {
  const renderer = new WebGPURenderer({ canvas, antialias: true, alpha: true, forceWebGL })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, .01, 3)
  camera.position.z = .65
  const device = new Group()
  device.rotation.order = 'ZYX'
  scene.add(device)
  const resources = new Set<{ dispose(): void }>()
  let disposed = false
  let pose = posterPose
  let viewWidth = 0
  let viewHeight = 0
  const dispose = () => {
    if (disposed) return
    disposed = true
    canvas.removeEventListener('webglcontextlost', onLost)
    for (const resource of resources) resource.dispose()
    resources.clear()
    scene.clear()
    void renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })

  try {
    signal.throwIfAborted()
    await renderer.init()
    signal.throwIfAborted()
    renderer.onDeviceLost = onLost
    canvas.addEventListener('webglcontextlost', onLost)
    const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/slab.glb`)
    const meshes: Mesh[] = []
    gltf.scene.traverse(object => {
      if (object instanceof Mesh) {
        meshes.push(object)
        if (signal.aborted) {
          object.geometry.dispose()
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose()
        } else {
          resources.add(object.geometry)
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) resources.add(material)
        }
      }
    })
    signal.throwIfAborted()
    device.add(gltf.scene)
    const edgeMaterial = new LineBasicNodeMaterial({ color: 0x302e29 })
    resources.add(edgeMaterial)
    function outline(mesh: Mesh, angle: number) {
      const edges = new EdgesGeometry(mesh.geometry, angle)
      resources.add(edges)
      mesh.add(new LineSegments(edges, edgeMaterial))
    }

    const keys = new Map<string, Mesh>()
    const tints = new Map<string, ReturnType<typeof uniform<number>>>()
    const display = createScreen()
    resources.add(display.map)
    resources.add(display.material)
    const chassis = meshes.find(mesh => mesh.name === 'ChassisBody')
    const screen = meshes.find(mesh => mesh.name === 'EInkScreen')
    const keyboard = meshes.find(mesh => mesh.name === 'KeyboardKeys')
    if (!chassis || !screen || !keyboard) throw new Error('SLAB model is missing required meshes.')
    for (const mesh of meshes) {
      if (mesh === screen) {
        applyScreenUVs(mesh.geometry)
        mesh.material = display.material
      } else {
        const material = steppedMaterial(finishes[mesh.name] ?? finishes.ChassisBody)
        resources.add(material)
        if (mesh === keyboard) {
          const keyGroup = new Group()
          keyGroup.name = 'Keycaps'
          keyGroup.position.copy(mesh.position)
          keyGroup.quaternion.copy(mesh.quaternion)
          keyGroup.scale.copy(mesh.scale)
          mesh.parent!.add(keyGroup)
          for (const part of splitKeyboard(mesh.geometry)) {
            const tint = uniform(0)
            const keyMaterial = steppedMaterial(finishes[mesh.name] ?? finishes.ChassisBody, tint)
            resources.add(keyMaterial)
            const key = new Mesh(part.geometry, keyMaterial)
            key.name = part.code
            key.position.copy(part.center)
            resources.add(part.geometry)
            outline(key, 36)
            keyGroup.add(key)
            keys.set(part.code, key)
            tints.set(part.code, tint)
          }
          mesh.removeFromParent()
        } else {
          mesh.material = material
          outline(mesh, mesh.name === 'CornerScrews' ? 68 : 32)
        }
      }
    }

    const solid: Mesh[] = []
    device.traverse(object => { if (object instanceof Mesh) solid.push(object) })
    device.updateMatrixWorld(true)
    const cloud: number[] = []
    const vertex = new Vector3()
    for (const mesh of solid) {
      const position = mesh.geometry.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        cloud.push(vertex.x, vertex.y, vertex.z)
      }
    }

    const shadowMaterial = new MeshBasicNodeMaterial({ color: 0x5b584e, opacity: .3, transparent: true, depthWrite: false })
    const shadow = new Mesh(new BufferGeometry(), shadowMaterial)
    shadow.frustumCulled = false
    shadow.renderOrder = -1
    scene.add(shadow)
    resources.add(shadowMaterial)
    resources.add(shadow.geometry)

    const p = new Vector3()
    function setPose(next: Pose) {
      pose = next
      device.rotation.set(...([pose.tilt, pose.yaw, pose.roll].map(MathUtils.degToRad) as [number, number, number]))
      device.position.y = 0
      device.updateMatrixWorld(true)
      const position = chassis!.geometry.getAttribute('position')
      const points = silhouette(Array.from({ length: position.count }, (_, i) => {
        p.fromBufferAttribute(position, i).applyMatrix4(chassis!.matrixWorld)
        return { x: p.x - .005, y: p.y - .007 }
      }))
      const positions: number[] = []
      for (let i = 1; i < points.length - 1; i++) {
        for (const v of [points[0], points[i], points[i + 1]]) positions.push(v.x, v.y, -.22)
      }
      const previous = shadow.geometry
      previous.dispose()
      resources.delete(previous)
      shadow.geometry = new BufferGeometry()
      shadow.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
      resources.add(shadow.geometry)
    }
    setPose(pose)
    const rest = new Map(Array.from(keys, ([code, mesh]) => [code, mesh.position.z]))
    const keyState = new Map(Array.from(keys.keys(), code => [code, { held: false, pulseUntil: 0, value: 0, from: 0, to: 0, start: 0, duration: PRESS.down }]))
    const waveOrder = Array.from(keys, ([code, mesh]) => ({ code, order: mesh.position.x - mesh.position.y * .6 }))
      .sort((a, b) => a.order - b.order)
      .map(item => item.code)
    const backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2'
    return {
      backend,
      present(base: Pose, progress: number, dragX: number, dragY: number, entry = 1, targets?: Framing) {
        if (base !== pose) {
          shadow.position.set(0, 0, 0)
          shadow.scale.setScalar(1)
          setPose(base)
        }
        const lerp = (a: number, b: number) => MathUtils.lerp(a, b, progress)
        const settle = 1 - MathUtils.clamp(entry, 0, 1)
        device.rotation.set(
          MathUtils.degToRad(lerp(pose.tilt, -6) + dragY + settle * 7),
          MathUtils.degToRad(lerp(pose.yaw, 8) + dragX - settle * 10),
          MathUtils.degToRad(lerp(pose.roll, -2) + settle * 5),
        )
        device.position.y = .012 * Math.sin(progress * Math.PI) + .003 * progress + settle * .014
        if (targets && viewWidth && viewHeight) {
          device.updateMatrixWorld(true)
          const e = device.matrixWorld.elements
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
          for (let i = 0; i < cloud.length; i += 3) {
            const x = cloud[i], y = cloud[i + 1], z = cloud[i + 2]
            const wx = e[0] * x + e[4] * y + e[8] * z + e[12]
            const wy = e[1] * x + e[5] * y + e[9] * z + e[13]
            if (wx < minX) minX = wx
            if (wx > maxX) maxX = wx
            if (wy < minY) minY = wy
            if (wy > maxY) maxY = wy
          }
          const [px, py, pw, ph] = targets.poster
          const [tx, ty, tw, th] = targets.terminal
          const rx = lerp(px, tx), ry = lerp(py, ty), rw = lerp(pw, tw), rh = lerp(ph, th)
          const bw = Math.max(1e-6, maxX - minX)
          const bh = Math.max(1e-6, maxY - minY)
          const scale = Math.min(rw / bw, rh / bh) * MathUtils.lerp(pose.zoom, 1, progress)
          const cx = (minX + maxX) / 2
          const cy = (minY + maxY) / 2
          camera.left = -viewWidth / (2 * scale)
          camera.right = viewWidth / (2 * scale)
          camera.top = viewHeight / (2 * scale)
          camera.bottom = -viewHeight / (2 * scale)
          camera.zoom = 1
          camera.position.set(cx - (rx + rw / 2 - viewWidth / 2) / scale, cy + (ry + rh / 2 - viewHeight / 2) / scale, .65)
          camera.updateProjectionMatrix()
        } else {
          camera.zoom = lerp(pose.zoom, .98)
          camera.position.set(0, 0, .65)
          camera.updateProjectionMatrix()
        }
        shadow.position.set(.008 * progress, -.02 * progress, 0)
        shadow.scale.setScalar(1 - .32 * progress)
        shadowMaterial.opacity = (.3 - .2 * progress) * (1 - settle)
      },
      screen: display.write,
      setKey(code: string, down: boolean) {
        const state = keyState.get(code)
        if (state) state.held = down
      },
      pulse(code: string, at: number) {
        const state = keyState.get(code)
        if (state) state.pulseUntil = Math.max(state.pulseUntil, at + PRESS.hold)
      },
      wave(at: number) {
        waveOrder.forEach((code, index) => {
          const state = keyState.get(code)
          if (state) state.pulseUntil = Math.max(state.pulseUntil, at + index * 12 + PRESS.hold)
        })
      },
      releaseAll() {
        for (const state of keyState.values()) {
          state.held = false
          state.pulseUntil = 0
        }
      },
      resize(width: number, height: number) {
        viewWidth = width
        viewHeight = height
        const span = .228
        const halfWidth = span / 2
        const halfHeight = halfWidth * height / width
        camera.left = -halfWidth - .004
        camera.right = halfWidth - .004
        camera.top = halfHeight - .005
        camera.bottom = -halfHeight - .005
        camera.updateProjectionMatrix()
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(width, height, false)
      },
      render(at: number) {
        let active = false
        for (const [code, state] of keyState) {
          const down = state.held || at < state.pulseUntil
          const target = down ? 1 : 0
          if (target !== state.to) {
            state.from = state.value
            state.to = target
            state.start = at
            state.duration = target ? PRESS.down : PRESS.up
          }
          if (down) active = true
          if (state.value !== state.to) {
            const t = Math.min(1, Math.max(0, (at - state.start) / state.duration))
            state.value = t >= 1 ? state.to : state.from + (state.to - state.from) * pressEase(t)
            keys.get(code)!.position.z = rest.get(code)! - .0022 * state.value
            tints.get(code)!.value = state.value * .42
            active = true
          }
        }
        renderer.render(scene, camera)
        return active
      },
      info() {
        return { draws: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles }
      },
      anchors() {
        const point = new Vector3()
        const out = {} as Anchors
        for (const id in anchorPoints) {
          const [x, y, z] = anchorPoints[id as keyof Anchors]
          point.set(x, y, z).applyMatrix4(device.matrixWorld).project(camera)
          out[id as keyof Anchors] = [Math.round((point.x + 1) * 500) / 1000, Math.round((1 - point.y) * 500) / 1000]
        }
        return out
      },
      dispose() {
        signal.removeEventListener('abort', dispose)
        dispose()
      },
    }
  } catch (error) {
    signal.removeEventListener('abort', dispose)
    dispose()
    throw error
  }
}

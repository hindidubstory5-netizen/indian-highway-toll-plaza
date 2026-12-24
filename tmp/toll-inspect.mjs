globalThis.self = globalThis
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const data = await readFile('public/models/indian_highway_toll_plaza__3d_environment.glb')
const loader = new GLTFLoader()
const gltf = await new Promise((resolve, reject) =>
  loader.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '', resolve, reject)
)

const counts = new Map()
let meshes = 0, triangles = 0

gltf.scene.traverse(o => {
  if (!o.isMesh) return
  meshes++
  const n = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3
  triangles += n
  const key = o.name || '(unnamed)'
  counts.set(key, (counts.get(key) || 0) + n)
})

console.log('Meshes:', meshes, 'Triangles:', triangles)
console.log([...counts].sort((a,b)=>b[1]-a[1]).slice(0,100)
  .map(([n,t]) => `${t} triangles | ${n}`).join('\n'))

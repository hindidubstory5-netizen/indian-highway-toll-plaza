import { readFile } from 'node:fs/promises'

const b = await readFile('public/models/indian_highway_toll_plaza__3d_environment.glb')
const len = b.readUInt32LE(12)
const j = JSON.parse(b.toString('utf8', 20, 20 + len))
const scene = j.scenes[j.scene || 0]
const nodes = j.nodes || []

function triangles(mesh) {
  return (j.meshes[mesh]?.primitives || []).reduce((s,p) => {
    const a = j.accessors[p.indices ?? p.attributes.POSITION]
    return s + (p.indices !== undefined ? a.count / 3 : Math.floor(a.count / 3))
  }, 0)
}

function walk(i, path, depth) {
  const n = nodes[i]
  const name = n.name || `Node_${i}`
  const next = [...path, name]
  if (n.mesh !== undefined) {
    console.log(`${triangles(n.mesh)} tris | mesh ${n.mesh} | ${next.join(' > ')}`)
  }
  for (const c of n.children || []) walk(c, next, depth + 1)
}

console.log('===== MESHES WITH HIERARCHY =====')
for (const i of scene.nodes || []) walk(i, [], 0)

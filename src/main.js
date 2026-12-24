import './style.css'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { playerController } from 'three-player-controller'

document.querySelector('#app').innerHTML = `
  <header>
    <div class="heading">INDIAN HIGHWAY TOLL PLAZA</div>
    <div class="subheading">3D ENVIRONMENT</div>
  </header>
  <div id="viewer">
    <div id="loading">Loading Toll Plaza...</div>
    <div id="error"></div>
  </div>
  <footer>
    <span>Joystick: Move</span>
    <span>Right Side: Camera</span>
    <button id="reset">RESET PLAYER</button>
  </footer>
`

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x171b22)

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100000)
// Camera position is managed by the character controller.

const isMobile = navigator.maxTouchPoints > 0 ||
  window.matchMedia('(max-width: 768px)').matches

const renderer = new THREE.WebGLRenderer({
  antialias: !isMobile,
  powerPreference: 'low-power'
})
renderer.setPixelRatio(Math.min(
  window.devicePixelRatio || 1,
  isMobile ? 0.85 : 1.0
))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15
document.querySelector('#viewer').appendChild(renderer.domElement)

const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = true
controls.dampingFactor = 0.06
controls.enablePan = false

scene.add(new THREE.HemisphereLight(0xffffff, 0x596b43, 2))

const sun = new THREE.DirectionalLight(0xffffff, 2.5)
sun.position.set(20, 40, 25)
scene.add(sun)

const dracoLoader = new DRACOLoader()
dracoLoader.setDecoderPath('/draco/')

const loader = new GLTFLoader()
loader.setDRACOLoader(dracoLoader)
let player = null
let playerReady = false
let spawnPosition = null

function isPhysicalStructureName(name) {
  return name.startsWith('SM_PillarColumn') ||
    name.startsWith('SM_PillarBasePlate') ||
    name.startsWith('SM_PillarCap') ||
    name.startsWith('SM_PillarPedastal') ||
    name.startsWith('SM_Booth_Wall') ||
    name.startsWith('SM_Booth_Glass') ||
    name.startsWith('SM_Booth_Roof') ||
    name.startsWith('SM_Booth_HorzBars') ||
    name.startsWith('SM_Booth_VertBars') ||
    name.startsWith('SM_Booth_Door') ||
    name.startsWith('SM_TollIsland') ||
    name.startsWith('SM_ConcreteBarricade') ||
    name.startsWith('SM_Kerb') ||
    name.startsWith('SM_Road_Surface') ||
    name.startsWith('SM_BoomBarrier') ||
    name.startsWith('SM_Canopy_Roof') ||
    name.startsWith('SM_Canopy_Beam') ||
    name.startsWith('SM_Canopy_Truss') ||
    name.startsWith('SM_Canopy_TopBrace') ||
    name.startsWith('SM_CanopyTopBoard') ||
    name.startsWith('SM_SignalPole')
}

function collectPhysicalCollisionRoots(model) {
  const roots = []
  model.traverse((object) => {
    if (!object.isGroup || !isPhysicalStructureName(object.name)) return
    roots.push(object)
  })
  return roots
}

function showError(error) {
  console.error('[GAME ROOT ERROR]', error)

  const loading = document.querySelector('#loading')
  const panel = document.querySelector('#error')

  if (loading) loading.style.display = 'none'

  if (panel) {
    const message = error?.stack || error?.message || String(error)

    panel.textContent = 'GAME ERROR:\n' + message
    panel.style.display = 'block'
    panel.style.whiteSpace = 'pre-wrap'
    panel.style.wordBreak = 'break-word'
    panel.style.overflowY = 'auto'
    panel.style.maxHeight = '55vh'
    panel.style.padding = '16px'
    panel.style.background = '#fff0f0'
    panel.style.color = '#a00000'
    panel.style.fontSize = '13px'
    panel.style.zIndex = '9999'
  }
}

window.addEventListener('error', (event) => {
  showError(event.error || event.message || 'Unknown browser error')
})

window.addEventListener('unhandledrejection', (event) => {
  showError(event.reason || 'Unknown promise rejection')
})

loader.load(
  '/models/toll_plaza_draco_test.glb',
  async (gltf) => {
    try {
      const model = gltf.scene
      scene.add(model)

      const originalBox = new THREE.Box3().setFromObject(model)
      const center = originalBox.getCenter(new THREE.Vector3())
      const size = originalBox.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)

      model.position.sub(center)
      model.scale.setScalar(1.8)
      model.rotation.y = Math.PI / 2
      model.updateMatrixWorld(true)

      // Grass texture
      const canvas = document.createElement('canvas')
      canvas.width = 256
      canvas.height = 256
      const ctx = canvas.getContext('2d')

      ctx.fillStyle = '#477b37'
      ctx.fillRect(0, 0, 256, 256)

      for (let i = 0; i < 2200; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#639447' : '#315f2d'
        ctx.fillRect(
          Math.random() * 256,
          Math.random() * 256,
          1 + Math.random() * 2,
          2 + Math.random() * 3
        )
      }

      const grassTexture = new THREE.CanvasTexture(canvas)
      grassTexture.wrapS = THREE.RepeatWrapping
      grassTexture.wrapT = THREE.RepeatWrapping
      grassTexture.repeat.set(12, 12)
      grassTexture.colorSpace = THREE.SRGBColorSpace

      const groundWidth = Math.max(size.x, size.z) * 3.5
      const groundLength = groundWidth * 4
      const modelBounds = new THREE.Box3().setFromObject(model)
      const groundOffset = Math.max(maxDim * 0.002, 0.03)
      const groundY = modelBounds.min.y - groundOffset

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(groundLength, groundWidth),
        new THREE.MeshStandardMaterial({
          map: grassTexture,
          roughness: 1
        })
      )

      ground.rotation.x = -Math.PI / 2
      ground.position.y = groundY
      scene.add(ground)

      model.updateMatrixWorld(true)
      ground.updateMatrixWorld(true)

      // Road approach side par character spawn
      spawnPosition = new THREE.Vector3(
        modelBounds.min.x - 3,
        groundY + 1.5,
        0
      )

      document.querySelector('#loading').textContent =
        'Loading Character...'

      const characterGltf = await loader.loadAsync(
        '/models/toll_character_ual.glb'
      )

      player = new playerController()

      await player.init({
        scene,
        camera,
        controls,
        manageCamera: true,

        playerModelConfig: {
          model: characterGltf.scene,
          animations: characterGltf.animations,
          scale: 0.013,
          idleAnim: 'Idle_Loop',
          walkAnim: 'Walk_Loop',
          runAnim: 'Sprint_Loop',
          jumpAnim: [
            'Jump_Start',
            'Jump_Loop',
            'Jump_Land'
          ],
          gravity: -980,
          jumpHeight: 450,
          speed: 220,
          runSpeed: 450
        },

        initPos: spawnPosition.clone(),

        // Actual Toll meshes + grass ground collision
        colliders: [
          {
            motion: 'static',
            shape: {
              kind: 'mesh',
              source: [...collectPhysicalCollisionRoots(model), ground]
            },
            useWorker: true
          }
        ],

        minCamDistance: 250,
        maxCamDistance: 900,
        camLookAtHeightRatio: 0.75,
        enableZoom: true,
        enableSpringCamera: true,
        followPlayerDirection: false,

        isFirstPerson: false,
        thirdMouseMode: 3,
        bindLookEvents: true,
        isShowMobileControls: true,

        mobileControls: {
          joystick: true,
          jump: {
            size: 66,
            right: 26,
            bottom: 26
          },
          fly: false,
          view: false,
          vehicle: false
        }
      })

      document.querySelector('#loading').textContent =
        'Building Toll Collision...'

      // Wait until actual mesh BVH collision is ready
      const start = performance.now()

      while (
        !player.isStaticColliderUsable() &&
        performance.now() - start < 60000
      ) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }

      if (!player.isStaticColliderUsable()) {
        throw new Error('Toll collision BVH did not become ready within 60 seconds.')
      }

      player.reset(spawnPosition.clone())
      playerReady = true
      document.querySelector('#loading').style.display = 'none'

      console.log('Character ready')
      console.log('Toll mesh collision ready')
    } catch (error) {
      showError(error)
    }
  },
  (event) => {
    if (event.total) {
      document.querySelector('#loading').textContent =
        `Loading Toll Plaza... ${Math.round(event.loaded / event.total * 100)}%`
    }
  },
  showError
)

function resize() {
  const viewer = document.querySelector('#viewer')
  const width = viewer.clientWidth
  const height = viewer.clientHeight
  if (!width || !height) return

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

window.addEventListener('resize', resize)
resize()

document.querySelector('#reset').addEventListener('click', () => {
  if (playerReady && spawnPosition) {
    player.reset(spawnPosition.clone())
  }
})

renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  showError(new Error('WebGL context lost. Device graphics memory may be full.'))
})

function animate() {
  requestAnimationFrame(animate)

  if (player && playerReady) {
    player.update()
  }

  renderer.render(scene, camera)
}

animate()

import * as T from 'three'
import { pivot, stroke } from './motion.js'
import { shadow } from './geometry.js'

const ease = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp

// Put a point in the bucket into world space, including the sideways swing.
export function fromBucket({x,y,tilt,swing},a,b,depth) {
  const reach = x-pivot+a*Math.cos(tilt)-b*Math.sin(tilt)
  return [pivot+reach*Math.cos(swing)-depth*Math.sin(swing),
    y+a*Math.sin(tilt)+b*Math.cos(tilt),reach*Math.sin(swing)+depth*Math.cos(swing)]
}

export function earth(scene) {
  const dummy = new T.Object3D()
  const stone = new T.DodecahedronGeometry(1)
  const clay = new T.MeshLambertMaterial({flatShading:true})
  function gravel(count) {
    const mesh = new T.InstancedMesh(stone,clay,count)
    mesh.frustumCulled = false
    for (let i=0;i<count;i++) {
      mesh.setColorAt(i,new T.Color(i%3 ? 0xa56232 : 0xcc8a50).multiplyScalar(.83+.3*Math.cos(i*13)))
    }
    scene.add(mesh)
    return mesh
  }
  function rock(mesh,i,x,y,z,size,roll=0) {
    dummy.position.set(x,y,z)
    dummy.rotation.set(i+roll,i*.37,roll*.5)
    dummy.scale.set(size,size*.84,size*1.18)
    dummy.updateMatrix()
    mesh.setMatrixAt(i,dummy.matrix)
  }
  const bank = gravel(106)
  for (let i=0;i<bank.count;i++) {
    const f = Math.sqrt(i/bank.count)
    rock(bank,i,5.42+1.22*f*Math.cos(i*2.4),.045+.39*(1-f),.88*f*Math.sin(i*2.4),.116+.185*(1-f))
  }
  shadow(scene,5.42,0,3.51,2.77)
  const contact = shadow(scene,0,0,2.21,1.62)
  const spoil = shadow(scene,3.88,3.02,2.68,2.24)
  const loads = [gravel(62),gravel(62)]
  const mound = new T.Mesh(new T.ConeGeometry(.87,1,13),new T.MeshLambertMaterial({color:0x995329,flatShading:true}))
  mound.position.set(3.88,0,3.02)
  scene.add(mound)

  // Each clod leaves the moving lip at a slightly different time. Capture
  // that launch position once so a falling load never follows the arm back.
  const clods = Array.from({length:loads[0].count},(_,i) => {
    const release = 4.51+.0066*i
    const depth = .32*Math.sin(i*17)
    const launch = fromBucket(stroke(release),-1.06,.316,depth)
    const size = .092+.039*Math.cos(i*33)
    return {release,launch,depth,size}
  })
  function deposit(mesh,pose,seconds,layer) {
    mesh.visible = seconds>1.18
    if (!mesh.visible) return
    for (let i=0;i<clods.length;i++) {
      const {release,launch,depth,size} = clods[i]
      const age = seconds-release
      if (age<0) {
        const slide = ease(age,-.33,0)
        const pos = fromBucket(pose,mix(-.53+.291*Math.sin(i*11),-1.06,slide),
          mix(.112+.215*Math.sin(i*7),.316,slide),depth)
        rock(mesh,i,...pos,size*ease(seconds,1.18+i*.01,1.95+i*.01))
      } else {
        // Early stones roll to the edge. Later ones settle near the crest.
        const radius = Math.sqrt(1-i/clods.length)
        const angle = 2.4*i+layer*1.1
        const floor = size*.7+(.41+.26*layer)*(1-radius)
        const fall = Math.sqrt((launch[1]-floor)/4.905)
        const bounce = Math.min(.18,Math.max(0,age-fall))
        const drift = (Math.min(age,fall)+bounce*.26)/(fall+.18*.26)
        const y = Math.max(floor,launch[1]-4.905*age*age)+4.905*bounce*(.18-bounce)
        rock(mesh,i,mix(launch[0],mound.position.x+.89*radius*Math.cos(angle),drift),y,
          mix(launch[2],mound.position.z+.89*radius*Math.sin(angle),drift),size,drift*5)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  // Sunlit dust at the cut and at impact. No exhaust from the bonnet.
  const data = new Uint8Array(32*32*4)
  for (let i=0;i<32*32;i++) {
    const r = Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/16
    data.set([255,255,255,Math.round(255*(1-ease(r,0,1)))],i*4)
  }
  const haze = new T.DataTexture(data,32,32)
  haze.magFilter = T.LinearFilter
  haze.needsUpdate = true
  const dust = Array.from({length:9},() => {
    const sprite = new T.Sprite(new T.SpriteMaterial({map:haze,color:0xe9b779,depthWrite:false}))
    scene.add(sprite)
    return sprite
  })
  return (t,pose,interruptedAt) => {
    const {seconds,second,y} = pose
    const [cx,,cz] = fromBucket(pose,-.53,0,0)
    contact.position.set(cx,.014,cz)
    contact.material.opacity = .62-.49*ease(y,.62,2.25)
    const first = t<0 ? seconds : interruptedAt
    const spilled = first>=4.51
    // An early stop keeps material in the grounded bucket until it is set
    // down. If the dump has started, let the released gravel finish falling.
    const settled = spilled ? first+Math.max(t,0) : first
    deposit(loads[0],pose,!spilled && t>=1.6 ? 0 : settled,0)
    loads[0].scale.y = spilled ? 1 : 1-ease(t,.94,1.6)
    deposit(loads[1],pose,second ? seconds : 0,Number(spilled))
    const base = ease(settled,5.05,5.49)
    const top = second ? ease(seconds,5.05,5.49) : 0
    spoil.material.opacity = Math.max(base,top)
    mound.visible = spoil.material.opacity>0
    mound.scale.y = .41*base+(spilled ? .26 : .41)*top
    mound.position.y = mound.scale.y/2
    bank.scale.y = 1-.33*ease(first,1.15,2.47)-(second ? .34*ease(seconds,1.15,2.47) : 0)
    const now = second ? seconds : first+Math.max(t,0)
    const dump = now>4
    for (let i=0;i<dust.length;i++) {
      const age = now-(dump ? 4.87 : 1.03)-i*(dump ? .061 : .13)
      const puff = dust[i]
      puff.visible = age>0 && age<.84 && (second || t<0 || first>(dump ? 4.51 : 1) && t<.84)
      if (!puff.visible) continue
      puff.position.set((dump ? 3.84 : 5.96-.15*i)+Math.sin(i*5)*(.38+age*.34),
        .22+age*.69,(dump ? 3.02 : .32)+Math.cos(i*4)*.49)
      puff.scale.setScalar(.39+age*1.17)
      puff.material.opacity = .39*Math.sin(Math.PI*age/.84)
    }
  }
}

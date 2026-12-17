import * as T from 'three'
import { earth } from './earth.js'
import { driver, mechanic } from './crew.js'
import { machine, union } from './machine.js'
import { armPose, diggingTime, duration, restart } from './motion.js'

const ease = T.MathUtils.smoothstep
const windowed = (t,a,b,c,d) => ease(t,a,b)-ease(t,c,d)

export function stage(t) {
  if (t<0) return 'dig'
  if (t<3) return 'fault'
  if (t<7.15) return 'call'
  if (t<9.47) return 'arrival'
  if (t<14.27) return 'repair'
  if (t<duration) return 'happy'
  return 'end'
}

// Gravity-fed drips from the supply connection stop as the seal tightens.
function leak(scene) {
  const [x,y,z] = union
  const oil = new T.MeshPhongMaterial({color:0xf17b18,emissive:0x732604,specular:0xffdf90,shininess:60})
  const bead = new T.SphereGeometry(1,10,8)
  const drops = Array.from({length:3},() => {
    const drop = new T.Mesh(bead,oil)
    scene.add(drop)
    return drop
  })
  const stain = new T.Mesh(new T.CircleGeometry(1,20),new T.MeshPhongMaterial({color:0x431f0b,specular:0xffb353}))
  stain.position.set(x,.021,z+.17)
  stain.rotation.x = -Math.PI/2
  scene.add(stain)
  return t => {
    stain.visible = t>.64
    const pool = .28*ease(t,.64,9.8)
    stain.scale.set(pool,pool*.62,1)
    for (let i=0;i<drops.length;i++) {
      const drop = drops[i]
      const age = (t-.28*i)%.84
      const born = t-age
      drop.visible = born>=0 && t>=.28*i && born<12.24 && age<.61
      if (!drop.visible) continue
      const fall = Math.max(0,age-.092)
      const radius = .048*ease(age,0,.08)*(1-.51*ease(t,1.47,3))
      drop.position.set(x+.024*Math.sin(i),y-.101-4.905*fall**2,z+.068+fall*.22)
      drop.scale.set(radius,radius*(1.25+fall*4),radius)
    }
  }
}

// Only the diagnosis and repair push in on the rear valve block. The dig
// widens with the reach and tilts down to follow the bucket over the pile.
export function framing(t,aspect,interruptedAt=diggingTime) {
  const opening = t<0 ? t : interruptedAt-diggingTime
  const swing = windowed(opening,-3.82,-2.09,-1.04,0)*(1-ease(t,0,1.12))
    +windowed(t,restart+1.97,restart+3.23,duration-.91,duration)
  const fault = windowed(t,.03,1.29,1.94,3.29)
  const call = windowed(t,1.89,3.32,6.64,9.27)
  const service = windowed(t,6.94,9.95,13.03,15.69)
  const yaw = .248-.089*swing+.67*call+.312*service
  const pitch = .192+.173*swing-.087*call+.026*service
  const width = 13.64-1.24*swing-7.62*fault-4.25*call-10.25*service
  const height = Math.max(width/aspect,6.58+.86*swing-2.66*fault-.36*call-4.13*service)
  const x = .66-.36*swing+1.59*fault-1.09*call+2.15*service
  const y = 2.08-.47*swing-.51*fault+.09*call-.84*service+Math.max(0,height-7)*.096
  const z = .74*service+.45*fault
  return {x,y,z,yaw,pitch,height}
}

export function buildStory(scene,camera,lowPower) {
  scene.add(new T.HemisphereLight(0xfff5e7,0xa08b80,1.31))
  const key = new T.DirectionalLight(0xfff2dd,2.64)
  key.position.set(-5,8,5)
  const rim = new T.DirectionalLight(0xffb258,3.7)
  rim.position.set(5,5,-6)
  if (!lowPower) {
    key.castShadow = true
    key.shadow.mapSize.set(512,512)
    Object.assign(key.shadow.camera,{left:-5.9,right:5.9,top:6.4,bottom:-4,near:1,far:23})
    key.shadow.normalBias = .036
    key.shadow.bias = -.0006
    key.shadow.camera.updateProjectionMatrix()
  }
  scene.add(key,rim)
  const backhoe = machine(scene)
  const operator = driver(scene)
  const repair = mechanic(scene,backhoe.nut)
  const gravel = earth(scene)
  const drip = leak(scene)
  if (!lowPower) scene.traverse(object => {
    if (!object.isMesh || !object.material.isMeshPhongMaterial) return
    object.castShadow = true
    object.receiveShadow = true
  })

  return (t,interruptedAt,aspect,kick) => {
    const view = framing(t,aspect,interruptedAt)
    camera.left = -(camera.right = view.height*aspect/2)
    camera.bottom = -(camera.top = view.height/2)
    camera.position.set(view.x-22*Math.sin(view.yaw),view.y+22*Math.tan(view.pitch),view.z+22*Math.cos(view.yaw))
    camera.lookAt(view.x,view.y,view.z)

    const pose = armPose(t,interruptedAt)
    backhoe.dig(pose)
    // The stabilisers and front bucket stay planted. Taps give feedback
    // through the view instead of throwing the wheels off the ground.
    camera.zoom = 1+.023*kick
    camera.updateProjectionMatrix()
    backhoe.door.rotation.y = 1.99*windowed(t,1.03,2.11,15.19,16.24)
    backhoe.headlights.visible = t<0 || t>=15.85
    operator(t,windowed(t,1.53,2.46,14.82,15.82),windowed(t,2.21,3.03,7.06,7.81),
      t<0 || t>=13.3,windowed(t,13.74,14.13,14.72,15.32),pose)
    repair(t)
    drip(t)
    gravel(t,pose,interruptedAt)
  }
}

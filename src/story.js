import * as T from 'three'
import { shadow } from './geometry.js'
import { driver, mechanic } from './crew.js'
import { machine } from './machine.js'

export const diggingTime = 6.4
export const duration = 21.2 // Seconds from the fault to the end of the last scoop.
const ease = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp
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

// Small instanced meshes for the gravel and smoke. Particle positions are
// functions of story time so that tapping, pausing or replaying never drifts.
function effects(scene) {
  const dummy = new T.Object3D()
  function cluster(count,geometry,color,opacity=1) {
    const material = new T.MeshLambertMaterial({color,flatShading:true,transparent:opacity<1,opacity})
    const particles = new T.InstancedMesh(geometry,material,count)
    particles.frustumCulled = false
    scene.add(particles)
    return particles
  }
  const rocks = cluster(38,new T.DodecahedronGeometry(1),0xad6e38)
  // Use a small group of feathered, translucent particles rather than
  // solid faceted smoke. Share one radial opacity map across all billows.
  const rgba = new Uint8Array(64*64*4)
  for (let i=0;i<64*64;i++) {
    const r = Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
    rgba.set([255,255,255,Math.round(255*(1-ease(r,0,1)))],i*4)
  }
  const puff = new T.DataTexture(rgba,64,64)
  puff.magFilter = T.LinearFilter
  puff.needsUpdate = true
  const cloud = Array.from({length:10}, (_,i) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({map:puff,color:i%3 ? 0x302a27 : 0x887861,depthWrite:false}))
    scene.add(sprite)
    return sprite
  })
  const pile = cluster(52,new T.DodecahedronGeometry(1),0x92603a)
  for (let i=0;i<pile.count;i++) {
    const f = i/pile.count
    dummy.position.set(4.32+Math.sin(i*27)*f,.26*(1-f),Math.cos(i*14)*f*.91)
    dummy.rotation.set(i,i*.34,0)
    dummy.scale.setScalar(.125+.113*(1-f))
    dummy.updateMatrix()
    pile.setMatrixAt(i,dummy.matrix)
  }
  return (t,phase,x,y,tilt) => {
    rocks.visible = phase>.35 && phase<.97
    if (rocks.visible) {
      for (let i=0;i<rocks.count;i++) {
        const age = Math.max(0,(phase-.653)*3.2-.004*i)
        const a = -.54+.26*Math.cos(i*24), b = .01+.138*Math.sin(i*17)
        dummy.position.set(x+a*Math.cos(tilt)-b*Math.sin(tilt)-age*(1.14+.41*Math.sin(i)),
          Math.max(.11,y+a*Math.sin(tilt)+b*Math.cos(tilt)-age*age*5.1),
          .327*Math.cos(i*9))
        dummy.rotation.set(i+age*7,i*3,age*4)
        dummy.scale.setScalar((.077+.039*Math.cos(i))*(1-ease(phase,.867,.97)))
        dummy.updateMatrix()
        rocks.setMatrixAt(i,dummy.matrix)
      }
      rocks.instanceMatrix.needsUpdate = true
    }
    for (let i=0;i<cloud.length;i++) {
      const sprite = cloud[i]
      const age = (t*.62+i/cloud.length)%1
      sprite.visible = t>=0 && t<8.6
      if (!sprite.visible) continue
      sprite.position.set(-1.66-age*.86+Math.sin(i*11)*.14,2.23+age*1.86,.22+Math.sin(i)*.21)
      sprite.scale.setScalar(.45+age*1.18)
      sprite.material.opacity = .66*(1-ease(age,.18,1))*ease(t,0,.59)*(1-ease(t,3.3,8.6))
    }
  }
}

// Turning towards the loader foreshortens its length during the push-in.
// Fit both the horizontal silhouette and the roof-to-ground span. Widescreen
// and tall phone canvases therefore use the same uninterrupted camera move.
export function framing(t,aspect) {
  const close = windowed(t,.76,3.04,15.38,17.66)
  const call = windowed(t,1.33,3,6.86,9.23)
  const repair = windowed(t,7.41,9.98,12.71,14.72)
  const yaw = .278+.546*close+.109*call-.244*repair
  const pitch = .16-.044*close-.067*repair
  const width = 12.76-3.07*close-.63*call+1.32*repair
  const height = Math.max(width/aspect,6.54-.32*close-.26*repair)
  const x = .063-.38*close-.17*call+.18*repair
  const y = 2.15+.045*call-.145*repair+Math.max(0,height-7)*.135
  return {x,y,yaw,pitch,height}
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
  const repair = mechanic(scene)
  const dust = effects(scene)
  const contact = shadow(scene,4.68,0,2.64,2.25)
  if (!lowPower) scene.traverse(object => {
    if (!object.isMesh || !object.material.isMeshPhongMaterial) return
    object.castShadow = true
    object.receiveShadow = true
  })

  // Capture the exact phase at a three-tap interruption. The arm eases into
  // the stalled pose instead of cutting to the end of a different stroke.
  return (t,initialPhase,aspect,kick) => {
    const view = framing(t,aspect)
    camera.left = -(camera.right = view.height*aspect/2)
    camera.bottom = -(camera.top = view.height/2)
    camera.position.set(view.x-22*Math.sin(view.yaw),view.y+22*Math.tan(view.pitch),22*Math.cos(view.yaw))
    camera.lookAt(view.x,view.y,0)
    camera.updateProjectionMatrix()

    const phase = t<0 ? initialPhase : t<17.6 ? initialPhase : Math.min(1,(t-17.6)/3.2)
    const stop = windowed(t,0,.64,16.87,17.6)
    const down = windowed(phase,0,.297,.371,.584)
    const scoop = windowed(phase,.26,.437,.564,.819)
    const release = windowed(phase,.551,.693,.797,.998)
    const x = mix(4.59+.446*down-.67*scoop+.479*release,4.83,stop)
    const y = mix(1.66-.951*down+.49*scoop+.12*release,1.08,stop)
    const tilt = mix(.041+.88*down-.69*scoop+.997*release,.375,stop)
    backhoe.dig(x,y,tilt)
    contact.position.x = x-.52
    contact.material.opacity = .64-.45*ease(y,.62,2.25)
    const rattle = windowed(t,0,.07,.24,.741)+.45*windowed(t,14.27,14.49,14.71,14.98)
    backhoe.frame.rotation.z = rattle*.019*Math.sin(t*41)+.019*kick
    backhoe.frame.position.y = .052*Math.abs(rattle*Math.sin(t*33))+.06*kick
    backhoe.door.rotation.y = 1.99*windowed(t,1.03,2.11,16.12,17.1)
    backhoe.headlights.visible = t<0 || t>=14.27
    operator(t,windowed(t,1.53,2.46,15.77,16.42),windowed(t,2.21,3.03,7.06,7.81),
      t<0 || t>=14.27,windowed(t,14.34,14.73,15.58,16.01))
    repair(t)
    dust(t,stop ? 0 : phase,x,y,tilt)
  }
}

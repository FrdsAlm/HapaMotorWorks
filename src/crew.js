import * as T from 'three'
import { union } from './machine.js'
import { group, mesh, box, rod, disk, panel, bake, shadow, yellow, ink, steel, chrome, sides } from './geometry.js'

const skin = 0xb96a3b, dark = 0x301d1b, navy = 0x19324c, blue = 0x2462ae
const orange = 0xff6417, stripe = 0xffedaf

// Rig faces +Z. Each limb rotates at the shoulder/hip and elbow/knee.
function person(parent,operator) {
  const root = group(parent)
  const shirt = operator ? orange : blue
  const torso = group(root)
  const jacket = [[.255,0],[.305,.069],[.272,.29],[.339,.531],[.306,.605],[.107,.684]]
  mesh(torso,new T.LatheGeometry(jacket.map(p=>new T.Vector2(...p)),12),shirt,[0,0,0]).scale.z = .646
  box(torso,navy,[0,.328,.182],[.047,.58,.021])
  rod(torso,ink,[0,.018,0],[0,.091,0],.31,14).scale.z = .66
  box(torso,chrome,[0,.053,.203],[.117,.048,.027])
  rod(torso,stripe,[0,.185,0],[0,.233,0],.301,14).scale.z = .668
  rod(torso,skin,[0,.597,0],[0,.801,0],.106)
  for (const s of sides) {
    box(torso,stripe,[s*.176,.426,.17],[.055,.383,.022]).rotation.z = -.19*s
    box(torso,navy,[s*.1,.598,.176],[.129,.115,.028]).rotation.z = -.67*s
    box(torso,shirt,[s*.171,.329,.188],[.167,.129,.029],.013)
  }
  bake(torso)

  const head = group(torso,[0,.894,0])
  head.scale.set(.78,.874,.802)
  const skull = [[.113,-.259],[.189,-.212],[.248,-.099],[.261,.096],[.228,.198],[.106,.254]]
  const face = new T.LatheGeometry(skull.map(p=>new T.Vector2(...p)),14)
  mesh(head,face,skin,[0,0,0]).scale.z = 1.045
  mesh(head,new T.SphereGeometry(.258,12,7),dark,[0,.072,-.071]).scale.set(1,.859,.908)
  mesh(head,new T.OctahedronGeometry(.059),0xaa5c31,[0,-.051,.256]).scale.set(.814,1.22,.912)
  for (const s of sides) {
    box(head,skin,[s*.25,-.033,-.02],[.063,.131,.082],.027)
    box(head,0xf1d3ab,[s*.098,.009,.247],[.081,.043,.013],.006).rotation.y = s*.33
    box(head,ink,[s*.092,.008,.258],[.042,.043,.016],.006)
    box(head,dark,[s*.105,.061,.248],[.119,.025,.022]).rotation.set(0,s*.36,.095*s)
    box(head,dark,[s*.24,.081,.072],[.042,.168,.069])
  }
  const hat = operator ? yellow : navy
  mesh(head,new T.SphereGeometry(.309,16,6,0,Math.PI*2,0,Math.PI/2),hat,[0,.135,0]).scale.y = operator ? .772 : .611
  rod(head,hat,[0,.131,0],[0,.169,0],operator ? .36 : .305,20).scale.z = 1.09
  box(head,operator ? yellow : blue,[0,.147,.274],[.514,.042,.319],.02)
  if (operator) {
    for (const x of [-.096,.096]) box(head,yellow,[x,.335,0],[.037,.057,.236],.017)
  } else {
    box(head,yellow,[0,.226,.295],[.136,.044,.014])
  }
  bake(head)
  const smile = group(head)
  panel(smile,0x4f251b,[[-.112,-.109],[0,-.127],[.112,-.109],[.074,-.169],[0,-.188],[-.074,-.169]],.014,.226)
  panel(smile,0xffeee3,[[-.093,-.121],[0,-.136],[.093,-.121],[.061,-.147],[0,-.162],[-.061,-.147]],.012,.238)
  bake(smile)
  const frown = group(head)
  for (const s of sides) box(frown,dark,[s*.043,-.143,.229],[.095,.019,.019]).rotation.z = -.31*s
  bake(frown)

  const limbs = sides.map(s => {
    const shoulder = group(torso,[s*.363,.54,0])
    box(shoulder,operator ? navy : shirt,[0,-.122,0],[.188,.391,.212],.054)
    box(shoulder,stripe,[0,-.184,0],[.193,.059,.215])
    const elbow = group(shoulder,[0,-.303,0])
    box(elbow,operator ? skin : blue,[0,-.132,0],[.16,.318,.167],.04)
    const hand = group(elbow,[0,-.335,0])
    box(hand,operator ? skin : ink,[0,0,0],[.159,.173,.19],.042)
    bake(shoulder)
    bake(elbow)
    bake(hand)
    const hip = group(root,[s*.176,0,0])
    box(hip,navy,[0,-.188,0],[.248,.488,.298],.052)
    const knee = group(hip,[0,-.408,0])
    box(knee,navy,[0,-.175,0],[.216,.385,.25],.035)
    box(knee,ink,[0,-.4,.055],[.244,.184,.392],.031)
    bake(hip)
    bake(knee)
    return {shoulder,elbow,hand,hip,knee}
  })
  return {root,torso,head,smile,frown,limbs}
}

export function driver(scene) {
  const {root,torso,head,smile,frown,limbs} = person(scene,true)
  root.scale.set(.86,.9,.86)
  const phone = group(limbs[0].hand)
  phone.scale.set(.88,.85,.88)
  box(phone,ink,[0,.086,0],[.197,.377,.059],.024)
  box(phone,0x40cbab,[0,.086,.033],[.166,.314,.01])
  box(phone,0xffffff,[0,.14,.04],[.066,.063,.009])
  box(phone,steel,[0,.089,-.034],[.062,.092,.009])
  bake(phone)
  // Swivel from the rear controls to the open door, then lean out to call.
  return (time,lean,take,happy,wave,controls) => {
    root.position.set(.074-.21*lean,2.123-.04*lean,.091+.799*lean)
    root.rotation.y = 1.22*(1-lean)-.79*lean
    torso.rotation.x = .047+.1*lean
    head.rotation.y = (.08+.31*controls.swing)*(1-lean)-.055*lean
    head.rotation.z = -.13*take+.1*wave*Math.sin(time*6)
    head.rotation.x = .064+wave*.12*Math.sin(time*8)+(1-lean)*(.27-.086*controls.y)
    smile.visible = happy
    frown.visible = !happy
    limbs.forEach(({hip,knee,shoulder,elbow},i) => {
      hip.rotation.x = -1.45+.21*lean
      knee.rotation.x = 1.45
      shoulder.rotation.x = -.78+.62*lean+(1-lean)*(i ? .18*controls.tilt : .19*controls.swing)
      shoulder.rotation.z = 0
      elbow.rotation.x = -.68+.55*lean+(1-lean)*(.17*controls.y-.3)
      if (!i) {
        shoulder.rotation.x -= .52*take
        shoulder.rotation.z = .24*take
        elbow.rotation.x -= 2.35*take
      } else {
        shoulder.rotation.z = wave*(2.1+.29*Math.sin(time*10))
        elbow.rotation.z = wave*(.94+.22*Math.sin(time*10))
      }
    })
    phone.visible = take>.12
    phone.rotation.x = -limbs[0].shoulder.rotation.x-limbs[0].elbow.rotation.x
    phone.rotation.y = take*1.22
    phone.rotation.z = take*.21
  }
}

const ease = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp
const weight = (t,a,b,c,d) => ease(t,a,b)-ease(t,c,d)

// Walk in from the rear on the near side, turn towards the valve block,
// and clear the entire swing radius before the operator can move the arm.
export function servicePose(t) {
  const arrive = ease(t,6.62,9.54), leave = ease(t,13.79,16.37)
  const walking = weight(t,6.62,7.16,9.08,9.61)+weight(t,13.72,14.24,15.98,16.37)
  const work = weight(t,9.42,10.13,12.99,13.62)
  const heading = -1.36-.84*ease(t,8.65,9.53)+3.62*ease(t,13.55,14.31)
  const x = 3.245+5.4*(1-arrive)+5.72*leave
  const y = .756+.041*walking*Math.abs(Math.sin(t*10))
  const z = .94+1.11*(1-ease(t,8.21,9.53))+1.35*ease(t,13.73,14.93)
  // Three pulls of a ratcheting spanner, with a short return after each.
  const turn = T.MathUtils.clamp((t-10.13)*1.06,0,3)
  const cycle = turn-Math.floor(turn)
  const pull = weight(cycle,0,.63,.69,1)
  const angle = 1.11-1.05*pull
  const tightened = -1.05*(Math.floor(turn)+ease(cycle,0,.63))
  return {x,y,z,heading,walking,work,angle,pull,tightened}
}

// Solve in the shoulder's parent space, using the length of the actual
// upper arm and forearm. Keep the elbow down and outside the body.
function reach({shoulder,elbow},target,side) {
  const end = shoulder.parent.worldToLocal(target.clone()).sub(shoulder.position)
  const direction = end.clone().normalize()
  const a = -elbow.position.y, b = .335
  const length = Math.min(end.length(),a+b)
  const along = (length**2+a*a-b*b)/(2*length)
  const bend = new T.Vector3(side*.6,-1,-.15)
  bend.addScaledVector(direction,-bend.dot(direction)).normalize()
  const joint = direction.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
  const down = new T.Vector3(0,-1,0)
  shoulder.quaternion.setFromUnitVectors(down,joint.clone().normalize())
  const forearm = direction.multiplyScalar(length).sub(joint)
  forearm.applyQuaternion(shoulder.quaternion.clone().invert())
  elbow.quaternion.setFromUnitVectors(down,forearm.normalize())
}

export function mechanic(scene,nut) {
  const {root,torso,head,smile,frown,limbs} = person(scene,false)
  root.scale.setScalar(.846)
  const shade = shadow(scene,0,0,1.47,1.1)
  frown.visible = false
  smile.visible = true
  const tool = group(scene)
  // The ring end sits on the hex union. The hand grips the other end.
  const handle = .343
  mesh(tool,new T.TorusGeometry(.099,.027,7,18),chrome,[0,handle,0])
  box(tool,chrome,[0,.099,0],[.063,.352,.039],.012)
  box(tool,0xf78b17,[0,-.009,0],[.076,.198,.06],.018)
  disk(tool,chrome,0,-.113,0,.046,.04)
  bake(tool)
  const lamp = new T.PointLight(0xffdda3,0,2.12,1.5)
  lamp.position.set(2.29,1.91,1.67)
  scene.add(lamp)
  const grip = new T.Vector3(), brace = new T.Vector3()
  const [px,py,pz] = union
  return t => {
    const {x,y,z,heading,walking,work,angle,pull,tightened} = servicePose(t)
    nut.rotation.z = tightened
    root.visible = tool.visible = shade.visible = t>=6.62 && t<16.37
    if (!root.visible) {
      lamp.intensity = 0
      return
    }
    lamp.intensity = .94*work
    root.position.set(x,y,z)
    root.rotation.y = heading
    shade.position.set(x,.011,z)
    torso.rotation.x = .105*walking+work*(.129+.084*pull)
    head.rotation.x = -.084*walking+work*(.045-.07*pull)
    head.rotation.y = .045*work+.2*walking
    limbs.forEach(({hip,knee,shoulder,elbow},i) => {
      const step = sides[i]*Math.sin(t*10)*walking
      hip.rotation.x = .63*step-.13*walking-.15*work*sides[i]
      knee.rotation.x = Math.max(0,-sides[i]*Math.cos(t*10))*.74*walking+.11*work
      shoulder.rotation.set(-.54*step-.17,sides[i]*.02,sides[i]*.086)
      elbow.rotation.set(-.34,0,0)
    })
    limbs[1].hand.getWorldPosition(grip)
    if (work>0) {
      grip.lerp(new T.Vector3(px+handle*Math.sin(angle),py-handle*Math.cos(angle),pz+.019),work)
      limbs[0].hand.getWorldPosition(brace)
      brace.lerp(new T.Vector3(px+.108,py-.107,pz-.175),work)
      reach(limbs[1],grip,1)
      reach(limbs[0],brace,-1)
    }
    tool.position.copy(grip)
    tool.rotation.z = mix(-.79,angle,work)
  }
}

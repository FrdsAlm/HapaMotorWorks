import * as T from 'three'
import { group, mesh, box, rod, panel, bake, shadow, yellow, ink, steel, chrome, sides } from './geometry.js'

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
  return (time,lean,take,happy,wave) => {
    root.position.set(.074-.21*lean,2.123-.04*lean,.091+.799*lean)
    root.rotation.y = 1.22*(1-lean)-.79*lean
    torso.rotation.x = .047+.1*lean
    head.rotation.y = -.58*(1-lean)-.055*lean
    head.rotation.z = -.13*take+.1*wave*Math.sin(time*6)
    head.rotation.x = .064+wave*.12*Math.sin(time*8)
    smile.visible = happy
    frown.visible = !happy
    limbs.forEach(({hip,knee,shoulder,elbow},i) => {
      hip.rotation.x = -1.45+.21*lean
      knee.rotation.x = 1.45
      shoulder.rotation.x = -.78+.62*lean
      shoulder.rotation.z = 0
      elbow.rotation.x = -.68+.55*lean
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

// Each transition has its own contact point. The mechanic sits, lies back,
// slides head first between the tyres, then moves clear before the restart.
export function servicePose(t) {
  const arrive = ease(t,6.45,8.69)
  const leave = ease(t,14.64,17.67)
  const seat = weight(t,8.52,9.14,13.67,14.33)
  const recline = weight(t,8.97,9.62,13.12,13.79)
  const under = weight(t,9.47,10.04,12.61,13.25)
  const work = weight(t,9.91,10.27,12.36,12.77)
  const walking = weight(t,6.45,6.8,8.26,8.77)+weight(t,14.56,15.04,17.36,17.67)
  const x = -6.7+6.21*arrive-7.71*leave
  const y = mix(.773,.224,seat)+.042*walking*Math.abs(Math.sin(t*11))
  const z = 1.9+.43*seat-.78*under
  const heading = 1.35-.86*ease(t,8.19,8.94)-1.92*ease(t,14.21,14.89)
  return {x,y,z,heading,walking,seat,recline,under,work}
}

export function mechanic(scene) {
  const {root,torso,head,smile,frown,limbs} = person(scene,false)
  root.scale.setScalar(.846)
  const shade = shadow(scene,0,1.8,1.79,1.24)
  frown.visible = false
  smile.visible = true
  const tool = group(limbs[0].hand)
  box(tool,chrome,[0,.102,0],[.055,.389,.048])
  panel(tool,chrome,[[-.04,.267],[-.119,.339],[-.116,.412],[-.064,.472],[-.061,.374],
    [.04,.354],[.087,.435],[.115,.367],[.087,.281]],.069)
  tool.scale.setScalar(.783)
  bake(tool)
  const lamp = new T.PointLight(0xffda95,0,1.84,1.5)
  lamp.position.set(-.92,.345,1.279)
  scene.add(lamp)

  return t => {
    root.visible = shade.visible = t>=6.45 && t<17.67
    if (!root.visible) {
      lamp.intensity = 0
      return
    }
    const {x,y,z,heading,walking,seat,recline,under,work} = servicePose(t)
    const twist = Math.sin(t*10)*work
    const squat = seat*(1-recline)
    lamp.intensity = .88*under
    root.position.set(x,y,z)
    root.rotation.y = heading
    shade.position.set(x,.011,z)
    shade.rotation.z = heading
    shade.scale.set(1-.28*seat,1+seat*1.59,1)
    torso.rotation.x = .09*walking+.29*squat-Math.PI/2*recline
    head.rotation.x = -.085*walking+.25*recline+.036*twist
    head.rotation.y = -.236+.29*under
    limbs.forEach(({hip,knee,shoulder,elbow},i) => {
      const step = sides[i]*Math.sin(t*11)*walking
      const stride = .63*step-.16*walking
      const flex = Math.max(0,-sides[i]*Math.cos(t*11))*.74*walking
      hip.rotation.x = mix(stride,-1.67-.56*squat-.09*i,seat)
      knee.rotation.x = mix(flex,.36+1.005*squat+.15*i,seat)
      shoulder.rotation.x = mix(-.55*step-.84*squat,-.16-(i ? .127 : .197)*under,recline)
      elbow.rotation.x = mix(-.31-.44*squat,-2.96+.138*under+.057*twist,recline)
      shoulder.rotation.z = sides[i]*(.076+.125*squat-.187*recline)
    })
    tool.rotation.x = -torso.rotation.x-limbs[0].shoulder.rotation.x-limbs[0].elbow.rotation.x+.25*walking
    tool.rotation.y = -.75+.85*recline
    tool.rotation.z = -.17+.55*twist
  }
}

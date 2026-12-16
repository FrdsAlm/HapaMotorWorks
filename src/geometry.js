import * as T from 'three'
import { workshopFinish } from './finishes.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Each rigid part uses one vertex-coloured mesh, including the tyre lugs,
// wheel hubs and clothing details. No per-frame geometry or shadow maps.
const painted = workshopFinish()
const vector = xyz => new T.Vector3(...xyz)
export const yellow = 0xfca609, gold = 0xd87a07, steel = 0x474849, chrome = 0xb1b6b8
export const ink = 0x12151b, iron = 0x25292e, rubber = 0x181717, sides = [-1,1]

export function group(parent, position = [0,0,0]) {
  const part = new T.Group()
  part.position.set(...position)
  parent.add(part)
  return part
}
export function mesh(parent, geometry, color, position) {
  const object = new T.Mesh(geometry,typeof color === 'number' ? painted : color)
  object.position.set(...position)
  if (typeof color === 'number') object.userData.color = color
  parent.add(object)
  return object
}
export function box(parent, color, position, size, radius = 0) {
  const geometry = radius ? new RoundedBoxGeometry(...size,1,radius) : new T.BoxGeometry(...size)
  return mesh(parent,geometry,color,position)
}
export function rod(parent,color,a,b,radius,edges=8) {
  const axis = vector(b).sub(vector(a))
  const rod = mesh(parent,new T.CylinderGeometry(radius,radius,axis.length(),edges),
    color,vector(a).lerp(vector(b),.5).toArray())
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  return rod
}
export function disk(parent,color,x,y,z,radius,depth,edges=16) {
  return rod(parent,color,[x,y,z-depth/2],[x,y,z+depth/2],radius,edges)
}
export function panel(parent,color,outline,width,z=0,bevel=0) {
  const shape = new T.Shape(outline.map(([x,y]) => new T.Vector2(x,y)))
  const geometry = new T.ExtrudeGeometry(shape,{
    depth:width-2*bevel, bevelEnabled:bevel>0, bevelThickness:bevel, bevelSize:bevel, bevelSegments:1
  })
  return mesh(parent,geometry,color,[0,0,z-width/2+bevel])
}

function finish(color) {
  if (color===chrome) return [.89,.22]
  if (color===yellow || color===gold) return [.39,.44]
  if (color===steel || color===iron) return [.30,.69]
  if (color===rubber || color===0x282728) return [.03,.82]
  if (color===ink) return [.17,.33]
  return [.07,.045]
}

export function bake(parent) {
  const parts = []
  for (const child of [...parent.children]) {
    if (child.userData.color === undefined) continue
    child.updateMatrix()
    const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
    geometry.applyMatrix4(child.matrix)
    geometry.deleteAttribute('uv')
    const {position} = geometry.attributes
    const tint = new T.Color(child.userData.color)
    const surface = finish(child.userData.color)
    const qualities = new Float32Array(position.count*2)
    const rgb = new Float32Array(3*position.count)
    geometry.computeBoundingBox()
    const {min,max} = geometry.boundingBox
    for (let i=0;i<position.count;i++) {
      qualities.set(surface,2*i)
      const brightness = .67+.45*(position.getY(i)-min.y)/(max.y-min.y || 1)
      rgb[3*i] = brightness*tint.r
      rgb[3*i+1] = brightness*tint.g
      rgb[3*i+2] = brightness*tint.b
    }
    geometry.setAttribute('finish',new T.BufferAttribute(qualities,2))
    geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
    parts.push(geometry)
    parent.remove(child)
    child.geometry.dispose()
  }
  if (parts.length) mesh(parent,mergeGeometries(parts),painted,[0,0,0])
  for (const part of parts) part.dispose()
}

function texture(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}
let shade
function drawShadow(ctx) {
  ctx.scale(2,1)
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'rgba(0,0,0,.94)')
  gradient.addColorStop(.45,'rgba(0,0,0,.76)')
  gradient.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,128,128)
}
export function shadow(parent,x,z,w,d,opacity=1) {
  shade ??= texture(drawShadow)
  const finish = shade.clone()
  finish.opacity = opacity
  const pad = mesh(parent,new T.PlaneGeometry(w,d),finish,[x,.012,z])
  pad.rotation.x = -Math.PI/2
  return pad
}
const labels = new Map()
export function badge(parent,text,x,y,z,width,tilt=0) {
  if (!labels.has(text)) labels.set(text,texture(ctx => {
    ctx.fillStyle = '#101217'
    ctx.beginPath()
    ctx.roundRect(0,0,256,128,12)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.font = '1000 106px Arial, sans-serif'
    ctx.fillText(text,128,102,220)
  }))
  const label = mesh(parent,new T.PlaneGeometry(width,width/2),labels.get(text),[x,y,z])
  label.rotation.z = tilt
}

// Coordinates of the two anchors are in adjacent local frames.
export function ram(parent,child,a,b,width) {
  const sleeve = group(parent,a)
  const piston = group(sleeve)
  rod(sleeve,iron,[0,0,0],[0,1,0],width)
  rod(sleeve,steel,[0,.947,0],[0,1,0],width*1.16)
  rod(piston,chrome,[0,0,0],[0,1,0],width*.59)
  bake(sleeve)
  bake(piston)
  const end = vector(b), axis = new T.Vector3(), up = new T.Vector3(0,1,0)
  let barrel
  return () => {
    child.updateMatrix()
    axis.copy(end).applyMatrix4(child.matrix).sub(sleeve.position)
    const length = axis.length()
    barrel ??= length*.64
    sleeve.scale.y = Math.min(barrel,length*.93)
    sleeve.quaternion.setFromUnitVectors(up,axis.normalize())
    piston.position.y = 1
    piston.scale.y = length/sleeve.scale.y-1
  }
}

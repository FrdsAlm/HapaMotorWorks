import * as T from 'three'
import { pivot } from './motion.js'
import { windowGlass } from './finishes.js'
import { group, mesh, box, disk, rod, panel, bake, shadow, badge, ram,
  sides, yellow, gold, steel, chrome, ink, iron, rubber } from './geometry.js'

// Side elevation in metres. The loader faces left, the backhoe works on the right.
const circle = Math.PI*2
function tyres(frame,x,r,z) {
  // A turned profile gives the tyres curved shoulders and recessed wheel rims.
  const profile = [[.52,-.36],[.75,-.36],[.865,-.329],[.936,-.255],[.947,-.17],
    [.947,.17],[.936,.255],[.865,.329],[.75,.36],[.62,.36],[.59,.347],[.55,.328],[.52,.28]]
  const tyre = new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*r)),32)
  for (const side of sides) {
    const wheel = group(frame,[x,r,side*z])
    mesh(wheel,tyre.clone(),rubber,[0,0,0]).rotation.x = Math.PI/2
    for (let i=0;i<26;i++) {
      const a = circle*i/26
      for (const half of sides) {
        const lug = box(wheel,0x282728,[Math.cos(a)*r*.945,Math.sin(a)*r*.945,half*r*.161],
          [r*.099,r*.132,r*.359])
        lug.rotation.z = a
        lug.rotateX(half*.54)
        lug.rotateY(-half*.108)
      }
    }
    disk(wheel,ink,0,0,0,r*.55,r*.557,32)
    const face = side*r*.288
    disk(wheel,gold,0,0,face,r*.526,r*.035,32)
    disk(wheel,yellow,0,0,side*r*.312,r*.429,r*.047,32)
    disk(wheel,gold,0,0,side*r*.337,r*.288,r*.026,24)
    disk(wheel,iron,0,0,side*r*.361,r*.216,r*.091,24)
    disk(wheel,steel,0,0,side*r*.407,r*.133,r*.05)
    if (side===1) {
      for (const [rad,depth,tube,color] of [[.527,.324,.03,yellow],[.589,.348,.009,iron],[.792,.355,.008,iron]]) {
        mesh(wheel,new T.TorusGeometry(r*rad,r*tube,5,32),color,[0,0,r*depth])
      }
      for (let i=0;i<8;i++) {
        const a = circle*i/8
        disk(wheel,chrome,Math.cos(a)*r*.265,Math.sin(a)*r*.265,r*.363,r*.025,.04,6)
        disk(wheel,iron,Math.cos(a)*r*.37,Math.sin(a)*r*.37,r*.339,r*.027,.009,8)
      }
    }
    bake(wheel)
    shadow(frame,x,side*z,r*1.91,r*1.62)
  }
  tyre.dispose()
}

function line(parent,colour,points,radius) {
  const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(parent,new T.TubeGeometry(curve,points.length*3,radius,6),colour,[0,0,0])
}

function loader(body) {
  // Wide front scoop, matching lift arms and tilt links.
  const scoop = [[-4.75,.37],[-4.18,.02],[-3.65,.03],[-3.44,.29],[-3.55,.99],[-3.72,1.35],[-4.27,1.23]]
  for (const side of sides) {
    const z = side*.82
    panel(body,yellow,[[-3.6,.22],[-2.43,1.34],[-1.93,1.92],[-.69,2.2],[-.65,1.81],[-1.82,1.54],[-2.29,1.1],[-3.48,.12]],.17,z,.018)
    panel(body,steel,scoop,.085,side*1.175,.019)
    panel(body,iron,[[-4.58,.395],[-4.11,.115],[-3.71,.12],[-3.53,.36],[-3.75,1.24],[-4.18,1.13]],.018,side*1.229)
    rod(body,ink,[-.85,1.46,z],[-1.96,1.25,z],.075)
    rod(body,chrome,[-1.96,1.25,z],[-2.66,1.16,z],.048)
    rod(body,iron,[-.77,2.23,z],[-1.9,2.05,z],.075)
    rod(body,ink,[-1.95,1.43,z],[-1.76,2.16,z],.071)
    rod(body,steel,[-1.76,2.16,z],[-3.58,.91,z],.042)
    for (const [x,y] of [[-.78,2.01],[-1.77,2.1],[-1.95,1.44],[-3.5,.34]]) {
      disk(body,iron,x,y,z,.091,.245)
      disk(body,chrome,x,y,z,.044,.26)
    }
  }
  panel(body,iron,[[-4.76,.36],[-4.2,0],[-3.63,0],[-3.41,.27],[-3.52,1.03],[-3.69,1.37],
    [-3.8,1.35],[-3.55,.32],[-3.72,.13],[-4.14,.13],[-4.7,.43]],2.37)
  box(body,steel,[-4.77,.38,0],[.115,.085,2.48])
  for (const z of [-1.05,-.7,-.35,0,.35,.7,1.05]) {
    box(body,steel,[-4.807,.39,z],[.16,.071,.144]).rotation.z = -.285
    box(body,steel,[-3.51,.87,z],[.088,.84,.076]).rotation.z = .21
  }
  line(body,ink,[[-.69,1.37,.91],[-1.45,1.38,.94],[-1.94,1.34,.94],[-2.23,1.44,.91]],.034)
  line(body,iron,[[-.7,2.20,.83],[-.85,2.34,.815],[-1.33,2.28,.815],[-1.76,2.17,.82]],.024)
  badge(body,'JCB',-1.345,1.903,.923,.605,.225)
}

function chassis(frame) {
  tyres(frame,-2.11,.623,.928)
  tyres(frame,.855,.947,.952)
  box(frame,ink,[-.49,.94,0],[4.56,.52,1.49],.07)
  box(frame,yellow,[-.49,1.33,0],[4.63,.265,1.64],.064)
  box(frame,iron,[-1.69,1.65,0],[1.82,.51,1.36])
  box(frame,steel,[-1.38,1.87,0],[.92,.34,1.22])
  for (let j=0;j<6;j++) box(frame,chrome,[-1.79+.14*j,2.08,.33],[.087,.28,.55])
  box(frame,ink,[-2.62,1.71,0],[.155,.75,1.38])
  for (let i=0;i<6;i++) box(frame,steel,[-2.702,1.51+.085*i,0],[.035,.025,1.16])
  // Fixed bonnet.
  const bonnet = group(frame,[-.69,1.986,0])
  panel(bonnet,yellow,[[-1.98,-.012],[-1.95,.188],[-1.67,.283],[-.04,.392],[0,0]],1.42,0,.023)
  box(bonnet,ink,[-.37,.46,.26],[.45,.141,.5])
  for (let i=0;i<9;i++) box(bonnet,ink,[-1.536+.069*i,.15,.717],[.033,.152,.012]).rotation.z=-.18
  bake(bonnet)
  box(frame,blackMetal,[-.965,.988,.84],[1.05,.47,.31],.052)
  box(frame,iron,[-1.118,.992,1.002],[.561,.329,.031],.014)
  for (const x of [-1.342,-.895]) {
    for (const y of [.876,1.112]) disk(frame,steel,x,y,1.024,.024,.022,6)
  }
  // Gearbox sump, crossmember and pipes, visible between the wheels.
  box(frame,iron,[-.87,.715,.16],[1.19,.215,1.36],.07)
  box(frame,steel,[-.875,.625,.63],[1.039,.072,.31])
  rod(frame,steel,[-1.79,.739,.11],[.37,.783,.12],.105)
  for (let i=0;i<5;i++) disk(frame,chrome,-1.228+.179*i,.633,.793,.021,.038,6)
  line(frame,ink,[[-1.34,.716,.874],[-1.123,.675,.907],[-.757,.689,.89],[-.316,.827,.89]],.028)
  box(frame,steel,[-.695,.767,1.078],[.86,.063,.31])
  box(frame,steel,[-.695,1.085,1.078],[.86,.08,.31])
  rod(frame,ink,[-.77,1.55,-.51],[-.77,3.09,-.51],.075)
  rod(frame,blackMetal,[-.77,3.09,-.51],[-.86,3.18,-.51],.071)
  rod(frame,steel,[-.77,2.4,-.51],[-.77,2.82,-.51],.092)
  for (const s of sides) {
    const z = s*.92
    panel(frame,yellow,[[-.62,1.38],[-.19,1.38],[.16,1.9],[.41,2.025],[1.61,2.025],
      [1.94,1.84],[1.94,1.98],[1.52,2.181],[.27,2.181],[-.06,1.97],[-.31,1.51],[-.62,1.51]],.65,z)
    box(frame,yellow,[2.045,1.32,z],[.252,1.78,.28],.025)
    box(frame,ink,[2.045,.315,z],[.164,.57,.17])
    box(frame,gold,[2.045,.064,z],[.454,.124,.474])
    disk(frame,steel,2.045,.495,z,.073,.369)
    box(frame,0xce3024,[2.05,1.929,z+s*.16],[.134,.231,.046])
  }
  box(frame,gold,[2.12,1.24,0],[.83,.707,1.39])
  loader(frame)
}
const blackMetal = 0x191e24

function cabin(body) {
  const glass = windowGlass()
  const outline = [[-.72,1.43],[-.72,2.49],[-.51,3.623],[1.53,3.623],[1.86,2.11],[.26,2.11],[-.18,1.43]]
  panel(body,0x263844,outline,.06,-.8)
  box(body,iron,[.016,1.544,0],[1.265,.25,1.68])
  box(body,iron,[1.03,2.053,0],[1.55,.24,1.62])
  box(body,ink,[.51,3.606,0],[2.25,.167,1.785],.06)
  box(body,yellow,[.51,3.716,0],[2.36,.15,1.86],.068)
  box(body,steel,[1.628,2.814,0],[.071,1.404,1.62]).rotation.z = .192
  box(body,glass,[-.621,2.937,0],[.045,1.209,1.55]).rotation.z = -.182
  rod(body,ink,[-.76,2.411,-.73],[-.639,3.132,.293],.019)
  rod(body,ink,[-.67,2.918,-.162],[-.582,3.382,.53],.021)
  rod(body,ink,[-.74,2.426,-.838],[-.74,2.426,.838],.047)
  line(body,steel,[[-.736,1.44,.929],[-.855,1.56,.979],[-.855,2.358,.986],[-.752,2.471,.927]],.026)
  for (const x of [-.7,-.636,-.572]) box(body,ink,[x,1.493,.899],[.034,.034,.168])
  box(body,ink,[.99,2.719,.804],[1.102,.052,.06])
  box(body,ink,[1.328,2.839,.807],[.047,1.419,.06])
  box(body,steel,[.49,3.798,-.013],[1.482,.063,1.277],.03)
  for (const z of [-.34,0,.34]) box(body,iron,[.52,3.842,z],[1.101,.044,.04])
  for (const z of [-.82,.82]) {
    rod(body,ink,[-.733,1.449,z],[-.733,2.461,z],.073)
    rod(body,ink,[-.733,2.448,z],[-.515,3.585,z],.073)
    rod(body,ink,[1.804,2.11,z],[1.5,3.578,z],.086)
    rod(body,ink,[.453,2.07,z],[.453,3.55,z],.062)
    rod(body,ink,[.42,2.137,z],[1.85,2.137,z],.049)
    box(body,ink,[-.656,3.531,z*.75],[.196,.19,.295],.041)
    box(body,chrome,[-.761,3.531,z*.75],[.044,.132,.213])
  }
  panel(body,glass,[[.475,2.17],[.475,3.52],[1.49,3.52],[1.776,2.17]],.02,.812)
  box(body,iron,[.41,2.419,.09],[.2,.86,.793],.08)
  box(body,ink,[.138,2.004,.09],[.74,.193,.813],.056)
  rod(body,blackMetal,[-.65,1.99,.13],[-.417,2.436,.13],.062)
  box(body,ink,[-.407,2.469,.13],[.359,.069,.521]).rotation.z = -.37
  rod(body,steel,[-.49,3.48,.838],[-.83,3.127,1.082],.026)
  box(body,ink,[-.84,3.075,1.094],[.124,.318,.175],.033)

  // Hinge at the back of the door. Opening it exposes the seat and the driver.
  const door = group(body,[.456,2.15,.90])
  const lower = [[-1.163,-.68],[-1.18,.197],[-.047,.197],[-.046,.02],[-.24,-.057],[-.663,-.68]]
  panel(door,iron,lower,.094)
  panel(door,glass,[[-1.157,.18],[-.966,1.405],[-.048,1.405],[-.048,.18]],.02)
  for (const [a,b] of [[[-1.15,.2,0],[-.946,1.398,0]],[[-.946,1.398,0],[-.04,1.398,0]],
    [[-.04,1.398,0],[-.04,.009,0]],[[-1.137,.2,0],[-.037,.2,0]]]) rod(door,ink,a,b,.039)
  box(door,chrome,[-.99,.055,.062],[.211,.043,.049])
  panel(door,0x2ca6be,[[-1.086,-.118],[-.788,-.118],[-.844,-.207],[-1.15,-.207]],.014,.051)
  bake(door)
  return door
}

// The supply block is fixed beside the stabiliser, outside the swing joint.
// Its hose union is also the pivot of the mechanic's spanner.
export const union = [2.55,1.48,.83]
function hydraulics(frame) {
  const [x,y,z] = union
  const nut = group(frame,union)
  box(frame,yellow,[2.43,1.36,.595],[.49,.69,.22],.05)
  box(frame,iron,[2.43,1.36,.72],[.436,.583,.071],.02)
  for (const offset of [0,-.25]) {
    const px = x+offset
    line(frame,rubber,[[px,y,.774],[px,1.82,.77],[px-.045,2.009,.687],
      [px-.184,2.087,.554],[px-.44,1.953,.45],[px-.51,1.51,.31]],.047)
    rod(frame,chrome,[px,1.53,.775],[px,1.72,.775],.063,10)
    rod(frame,steel,[px,1.64,.775],[px,1.68,.775],.065,10)
    disk(frame,steel,px,y,.758,.122,.091)
    disk(frame,offset ? chrome : 0xec7420,px,y,.799,.109,.037)
    const fitting = offset ? group(frame,[px,y,z]) : nut
    disk(fitting,chrome,0,0,0,.088,.085,6)
    disk(fitting,ink,0,0,.044,.054,.016)
    disk(fitting,steel,0,0,.056,.037,.022,6)
    if (!offset) box(fitting,yellow,[0,.051,.056],[.021,.056,.009])
    bake(fitting)
    disk(frame,chrome,px,1.168,.773,.052,.057,6)
  }
  return nut
}

function backhoe(frame) {
  const carriage = group(frame,[pivot,0,0])
  const boom = group(carriage,[0,1.11,0])
  const stick = group(boom,[.61,3.24,0])
  const bucket = group(stick,[1.54,-2.69,0])
  panel(boom,yellow,[[-.14,-.13],[-.19,.469],[-.457,1.064],[-.425,1.25],[.39,3.376],
    [.699,3.447],[.838,3.229],[.307,1.37],[.231,.12],[.132,-.114]],.478,0,.022)
  panel(stick,yellow,[[-.125,.174],[.074,.299],[.315,.203],[.695,-.401],[1.463,-2.211],
    [1.735,-2.643],[1.621,-2.836],[1.389,-2.821],[.975,-2.211],[-.236,-.032]],.384,0,.018)
  for (const z of [-.14,.14]) {
    line(boom,ink,[[.234,.06,z],[.356,1.55,z],[.839,3.126,z],[.746,3.527,z],[.408,3.467,z]],.026)
  }
  for (const y of [.48,.65,.82]) disk(boom,gold,.048,y,.252,.038,.034,8)
  line(stick,ink,[[.128,.299,.108],[.694,-.26,.116],[1.281,-1.83,.11],[1.436,-2.28,.123]],.024)
  badge(boom,'JCB',.134,1.915,.251,.845,1.224)
  badge(stick,'3DX',.34,-.273,.215,.668,-1.01)
  const cheek = [[-.09,.18],[-.373,.049],[-1.04,.302],[-.95,-.09],[-.771,-.347],
    [-.557,-.437],[-.231,-.393],[.115,-.063]]
  for (const side of sides) {
    panel(bucket,steel,cheek,.052,side*.427)
    panel(bucket,iron,[[-.122,.084],[-.348,-.042],[-.928,.203],[-.85,-.064],
      [-.66,-.283],[-.367,-.35],[.019,-.097]],.027,side*.469)
    panel(bucket,steel,[[-.4,.015],[-.39,.26],[-.285,.312],[.08,.044],[-.03,-.11]],.067,side*.202)
  }
  // Leave the mouth open so the load sits inside the curved bucket.
  panel(bucket,iron,[...cheek.slice(2),[.025,-.045],[-.251,-.32],[-.54,-.356],
    [-.718,-.28],[-.873,-.068],[-.96,.29]],.812)
  box(bucket,steel,[-1.012,.269,0],[.103,.089,.94]).rotation.z = -.38
  for (const z of [-.295,.295]) {
    line(boom,rubber,[[-.175,.17,z],[-.271,.55,z],[-.456,1.124,z],
      [-.4,1.43,z],[.396,3.397,z],[.664,3.508,z],[.786,3.259,z]],.035)
    rod(boom,chrome,[-.36,1.539,z],[-.29,1.718,z],.047)
  }
  line(stick,ink,[[.118,.25,.208],[.344,.315,.265],[.533,.233,.277],[.61,-.252,.286]],.032)
  for (let i=-2;i<=2;i++) box(bucket,chrome,[-1.054,.301,.176*i],[.143,.081,.09]).rotation.z = -.38
  for (const [part,x,y,r] of [[boom,0,0,.17],[boom,-.331,1.147,.108],[boom,.61,3.24,.144],
    [stick,.512,-.222,.087],[stick,1.25,-2.14,.082],[bucket,-.3,.22,.094],[bucket,0,0,.103]]) {
    disk(part,gold,x,y,0,r,.659)
    disk(part,steel,x,y,0,r*.64,.707)
    disk(part,chrome,x,y,0,r*.36,.744)
  }
  bake(boom)
  bake(stick)
  bake(bucket)
  // The bucket cylinder pushes a rocker. Two fixed-length links connect
  // its moving pin to the dipper and to the ear welded onto the bucket.
  const rocker = group(stick,[1.25,-2.14,0])
  const link = group(bucket,[-.3,.22,0])
  for (const side of sides) {
    for (const [part,length,z] of [[rocker,.47,.322],[link,.49,.251]]) {
      const depth = side*z
      rod(part,steel,[0,0,depth],[length,0,depth],.058)
      disk(part,iron,length,0,depth,.082,.088)
    }
  }
  disk(rocker,chrome,.47,0,0,.047,.777)
  bake(rocker)
  bake(link)
  const rams = [
    ram(carriage,boom,[-.471,1.147,.335],[-.331,1.147,.335],.087,.71),
    ram(boom,stick,[-.389,1.348,.15],[-.067,.235,.15],.085,1.45),
    ram(stick,rocker,[.512,-.222,.283],[.47,0,.283],.076,1.59)
  ]
  const upper = stick.position.length(), lower = bucket.position.length()
  // Solve the dipper and boom angles from the bucket hinge, keeping the
  // bucket tilt independent so the teeth enter the gravel before it curls.
  return ({x,y,tilt,swing}) => {
    carriage.rotation.y = -swing
    const dx = x-pivot, dy = y-boom.position.y
    const distance = Math.hypot(dx,dy), angle = Math.atan2(dy,dx)
    const offset = (a,b) => Math.acos((distance**2+a*a-b*b)/(2*a*distance))
    boom.rotation.z = angle+offset(upper,lower)-Math.atan2(3.24,.61)
    stick.rotation.z = angle-offset(lower,upper)-Math.atan2(-2.69,1.54)-boom.rotation.z
    bucket.rotation.z = tilt-stick.rotation.z-boom.rotation.z
    // Intersect the two link circles, taking the pin on the outer side.
    const c = Math.cos(bucket.rotation.z), s = Math.sin(bucket.rotation.z)
    const ex = .29-.3*c-.22*s, ey = -.55-.3*s+.22*c
    const d = Math.hypot(ex,ey)
    const along = (.47**2-.49**2+d*d)/(2*d)
    const height = Math.sqrt(.47**2-along*along)
    rocker.rotation.z = Math.atan2(ey,ex)+Math.atan2(height,along)
    link.rotation.z = Math.atan2(.47*Math.sin(rocker.rotation.z)-ey,
      .47*Math.cos(rocker.rotation.z)-ex)-bucket.rotation.z
    for (const update of rams) update()
  }
}

export function machine(scene) {
  const frame = group(scene)
  chassis(frame)
  const nut = hydraulics(frame)
  const door = cabin(frame), dig = backhoe(frame)
  shadow(scene,-.43,.03,7.63,4.21)
  shadow(scene,-1.44,1.3,9.6,3.31,.48)
  shadow(scene,2.045,.94,1.3,1.1)
  shadow(scene,-4.05,0,2.58,3.46)
  for (const x of [-2.12,.86]) shadow(scene,x,.98,2.44,1.82)
  const lamp = new T.MeshBasicMaterial({color:0xfff8b1})
  const headlights = group(frame)
  for (const z of [-.615,.615]) box(headlights,lamp,[-.792,3.531,z],[.012,.142,.219])
  bake(frame)
  return {nut,door,dig,headlights}
}

import { OrthographicCamera, PCFShadowMap, Scene, WebGLRenderer } from 'three'
import { buildStory, stage } from './story.js'
import { diggingTime, duration } from './motion.js'

export function mount(canvas,context,lowPower) {
  const hero = canvas.closest('.hero')
  const player = canvas.closest('.machine')
  const playback = player.querySelector('.playback')
  const surface = player.querySelector('.stage')
  const bubble = player.querySelector('.call-bubble')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new WebGLRenderer({canvas,context,alpha:true,antialias:!lowPower})
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,.1,60)
  renderer.shadowMap.enabled = !lowPower
  renderer.shadowMap.type = PCFShadowMap
  const draw = buildStory(scene,camera,lowPower)
  const pixelLimit = lowPower ? 135000 : 360000
  const interval = 1000/(lowPower ? 20 : 24)
  let aspect = 1, time = -diggingTime, interruptedAt = diggingTime, taps = 0
  let playing = !motion.matches, inView = false, lastTime, nextFrame, frame, kickAt
  let currentStage, currentAction
  function controls() {
    const next = stage(time)
    if (currentStage!==next) {
      currentStage = player.dataset.stage = next
      bubble.hidden = next!=='call'
    }
    const action = next==='end' ? 'replay' : playing ? 'pause' : 'play'
    if (currentAction!==action) {
      currentAction = action
      for (const item of playback.children) item.hidden = item.dataset.action!==action
    }
  }
  function render(now) {
    const kick = kickAt ? Math.sin(Math.PI*Math.min(1,(now-kickAt)/230)) : 0
    draw(time,interruptedAt,aspect,kick)
    renderer.render(scene,camera)
    controls()
  }
  function tick(now) {
    frame = 0
    if (!playing || !inView || document.hidden || hero.classList.contains('photo')) return
    if (nextFrame===undefined || now>=nextFrame-.5) {
      const dt = lastTime===undefined ? 0 : (now-lastTime)/1000
      lastTime = now
      nextFrame = Math.max(now,(nextFrame ?? now)+interval)
      if (nextFrame===now) nextFrame += interval
      time = Math.min(duration,time+dt)
      if (time===duration) playing = false
      render(now)
    }
    if (playing) frame = requestAnimationFrame(tick)
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame)
    lastTime = nextFrame = undefined
    controls()
    if (playing && inView && !document.hidden && !hero.classList.contains('photo')) frame = requestAnimationFrame(tick)
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    aspect = w/h
    // Never allocate a device-resolution buffer on high-DPI phones.
    const scale = Math.min(devicePixelRatio,lowPower ? 1 : 1.5,Math.sqrt(pixelLimit/(w*h)))
    renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false)
    render(performance.now())
  }
  function playPause() {
    if (time===duration) {
      time = -diggingTime
      interruptedAt = diggingTime
      taps = 0
      kickAt = undefined
    }
    playing = !playing
    sync()
  }
  function tap() {
    if (time>=0) return
    taps++
    if (taps===3) {
      interruptedAt = diggingTime+time
      time = 0
    }
    kickAt = performance.now()
  }
  playback.addEventListener('click',playPause)
  surface.addEventListener('click',() => time<0 && playing ? tap() : playPause())
  motion.addEventListener('change',() => {
    if (motion.matches) playing = false
    sync()
  })
  document.addEventListener('visibilitychange',sync)
  new MutationObserver(sync).observe(hero,{attributes:true,attributeFilter:['class']})
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio>=.2
    sync()
  },{threshold:[0,.2]}).observe(canvas)
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextlost', () => {
    playing = false
    hero.classList.remove('interactive')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    resize()
    hero.classList.add('interactive')
  })
  resize()
  hero.classList.add('interactive')
}

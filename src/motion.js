import { MathUtils } from 'three'

export const diggingTime = 6.4
export const duration = 21.2
export const restart = 16.42
export const pivot = 2.44
const {smoothstep, lerp} = MathUtils

// A stroke lasts 6.4 s. Reach in the plane of the arm, then slew the whole
// assembly about the rear kingpost. Positive curl angles point the teeth down.
// Columns: seconds, bucket pin X and Y (metres), pitch, slew (radians).
const keys = [
  [0,    5.63, 1.88,  .84, 0],
  [ .83, 6.43, 1.25, 1.48, 0], // plant the teeth
  [1.36, 5.97,  .99, 1.21, 0],
  [1.95, 5.21,  .68,  .64, 0], // draw the dipper while curling
  [2.48, 4.82,  .85, -.18, 0],
  [3.08, 4.96, 1.86, -.38, .17],
  [3.77, 5.36, 2.62, -.26, .83],
  [4.22, 5.61, 2.83,  .34, 1.05],
  [4.97, 5.86, 2.68, 1.89, 1.09], // roll out above the spoil pile
  [5.36, 5.72, 2.39, 1.76, .99],
  [6.4,  5.37, 1.53,  .94, 0]
]

// Monotone cubic interpolation shares velocity at adjacent keys. Each valve
// can change direction or come to rest without stopping the other joints.
const slopes = keys.map((row,i) => row.map((v,j) => {
  if (!i || i===keys.length-1) return 0
  const prev = keys[i-1], next = keys[i+1]
  const a = (v-prev[j])/(row[0]-prev[0]), b = (next[j]-v)/(next[0]-row[0])
  return a*b>0 ? 2*a*b/(a+b) : 0
}))

export function stroke(seconds) {
  const i = keys.findIndex((key,j) => j>0 && seconds<=key[0])
  const a = keys[i-1], b = keys[i], dt = b[0]-a[0]
  const u = (seconds-a[0])/dt
  const axis = j => lerp(a[j],b[j],u*u*(3-2*u)) +
    dt*u*(1-u)*((1-u)*slopes[i-1][j]-u*slopes[i][j])
  return {x:axis(1),y:axis(2),tilt:axis(3),swing:axis(4)}
}

// After the repair, start at the parked bucket, test lift, then make a
// second cut. Keep the last dump on screen until the stones have landed.
export function armPose(t,interruptedAt=diggingTime) {
  const second = t>=restart
  const elapsed = second ? diggingTime*(t-restart)/(duration-restart) : t<0 ? diggingTime+t : interruptedAt
  const seconds = MathUtils.clamp(elapsed,0,diggingTime)
  const pose = stroke(seconds)
  const parked = second ? 1-smoothstep(seconds,0,.84) : smoothstep(t,0,1.08)
  pose.x = lerp(pose.x,5.03,parked)
  pose.tilt = lerp(pose.tilt,.22,parked)
  pose.swing *= 1-parked
  pose.y = lerp(pose.y,.548,parked)
  // Keep the curved shell and cutting edge above grade, including when
  // a tap interrupts an open bucket halfway through the return swing.
  const c = Math.cos(pose.tilt), s = Math.sin(pose.tilt)
  pose.y = Math.max(pose.y,.557*s+.437*c,.771*s+.347*c,.95*s+.09*c,1.13*s-.26*c)
  return {...pose,seconds,second}
}

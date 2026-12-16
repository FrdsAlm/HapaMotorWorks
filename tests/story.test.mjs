import { test } from 'node:test'
import assert from 'node:assert/strict'
import { framing, duration, diggingTime } from '../src/story.js'
import { servicePose } from '../src/crew.js'

test('loader, tyres, bucket, arm and cab stay in view throughout the camera move', () => {
  const points = [
    [-4.89,.36,-1.24],[-4.89,.36,1.24],[-4.2,0,1.24],
    [-2.11,0,1.14],[.855,0,1.28],[2.04,0,1.14],
    [-.67,3.86,-.93],[1.71,3.86,.93],[3.45,4.62,-.34],[5.29,.4,.47]
  ]
  for (const aspect of [.75,1,1.2,1.4,1.6,1.85,2.25]) {
    for (let t=-diggingTime;t<duration;t+=.05) {
      const {x,y,height,yaw,pitch} = framing(t,aspect)
      for (const [px,py,pz] of points) {
        const horizontal = (px-x)*Math.cos(yaw)+pz*Math.sin(yaw)
        const depth = -(px-x)*Math.sin(yaw)+pz*Math.cos(yaw)
        const vertical = (py-y)*Math.cos(pitch)-depth*Math.sin(pitch)
        assert.ok(Math.abs(horizontal)<.48*height*aspect && Math.abs(vertical)<.48*height,
          'Frame at '+t+' seconds, aspect '+aspect+', point '+[px,py,pz])
      }
    }
  }
})

test('mechanic works below the chassis and moves clear before the engine restarts', () => {
  for (let t=10.3;t<=12.35;t+=.05) {
    const {x,y,z,heading,recline,work} = servicePose(t)
    assert.equal(work,1)
    assert.equal(recline,1)
    const headX = x-.894*.846*Math.sin(heading)
    const headZ = z-.894*.846*Math.cos(heading)
    assert.ok(headX > -1.48 && headX < -.10)
    assert.ok(headZ<1 && y+.25<.59)
  }
  const clear = servicePose(14.27)
  assert.equal(clear.under,0)
  assert.equal(clear.recline,0)
  assert.ok(clear.z>1.7)
})

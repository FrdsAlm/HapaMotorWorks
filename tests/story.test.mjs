import { test } from 'node:test'
import assert from 'node:assert/strict'
import { framing, stage } from '../src/story.js'
import { armPose, diggingTime, duration, restart } from '../src/motion.js'
import { fromBucket } from '../src/earth.js'
import { union } from '../src/machine.js'
import { servicePose } from '../src/crew.js'

test('one dig, hydraulic repair and resumed digging fit the original runtime', () => {
  assert.equal(Math.round((diggingTime+duration)*1000),27600)
  assert.deepEqual(armPose(27.6-diggingTime),armPose(duration))
  assert.deepEqual([-6.4,0,3,7.15,9.47,14.27,21.2].map(stage),
    ['dig','fault','call','arrival','repair','happy','end'])
  for (const start of [-diggingTime,restart]) {
    const pose = seconds => armPose(start+seconds*(start<0 ? 1 : (duration-restart)/diggingTime),diggingTime)
    const bite = pose(.86), curl = pose(2.46), lift = pose(3.13), dump = pose(4.92)
    assert.ok(fromBucket(bite,-1.1,.29,0)[1]<.3)
    assert.ok(bite.x-curl.x>1.4 && curl.tilt<0 && curl.swing===0)
    assert.ok(lift.y>1.8 && lift.tilt<0 && lift.swing<.25)
    assert.ok(dump.swing>1 && dump.tilt>1.8)
    assert.ok(fromBucket(dump,-1.06,.316,0)[2]>2.5)
  }
})

test('a three-tap stop starts at the current arm and camera pose and settles on grade', () => {
  for (let i=0;i<=64;i++) {
    const before = i/10-diggingTime
    const at = diggingTime+before
    assert.deepEqual(armPose(0,at),armPose(before,diggingTime))
    assert.deepEqual(framing(0,1.3,at),framing(at-diggingTime,1.3))
    for (let t=0;t<1.2;t+=.03) {
      const pose = armPose(t,at)
      for (const [a,b] of [[-1.13,.26],[-.95,-.09],[-.771,-.347],[-.557,-.437]]) {
        assert.ok(fromBucket(pose,a,b,0)[1]>=-1e-6)
      }
    }
    assert.equal(armPose(1.2,at).swing,0)
  }
})

test('the arm stays grounded until the mechanic leaves the swing area', () => {
  const parked = armPose(1.1,diggingTime)
  assert.ok(fromBucket(parked,-.557,-.437,0)[1]<.01)
  for (let t=1.1;t<restart;t+=.04) {
    assert.deepEqual(armPose(t,diggingTime),parked)
    const {x,z,work} = servicePose(t)
    if (t>10.14 && t<12.97) {
      assert.equal(work,1)
      assert.ok(x>union[0] && x-union[0]<.8 && z>union[2])
    }
  }
  assert.ok(servicePose(restart).x>7)
})

test('the fitting tightens on each pull and holds on the return stroke', () => {
  let previous = 0
  for (let t=9;t<14;t+=.01) {
    const {tightened,work} = servicePose(t)
    assert.ok(tightened<=previous)
    if (tightened<previous) assert.equal(work,1)
    previous = tightened
  }
  assert.ok(previous < -3)
})

test('wide shots keep the whole machine in frame and close-ups follow the fitting', () => {
  const machine = [
    [-4.89,.36,-1.24],[-4.89,.36,1.24],[-4.2,0,1.24],
    [-2.11,0,1.14],[.855,0,1.28],[2.04,0,1.14],
    [-.67,3.86,-.93],[1.71,3.86,.93],[3.45,4.62,-.34]
  ]
  for (const aspect of [.75,1,1.2,1.4,1.6,1.85,2.25]) {
    for (let t=-diggingTime;t<duration;t+=.05) {
      const {x,y,z,height,yaw,pitch} = framing(t,aspect)
      const pose = armPose(t,diggingTime)
      const points = [union]
      if (t<=0 || (t>=3.32 && t<=6.64) || t>=15.69) {
        points.push(...machine,fromBucket(pose,.1,0,.47),fromBucket(pose,-1.12,.26,-.47))
      }
      if (t>=9.47 && t<=13.47) points.push([3.41,1.8,1.1],[2.55,.97,.86])
      for (const [px,py,pz] of points) {
        const horizontal = (px-x)*Math.cos(yaw)+(pz-z)*Math.sin(yaw)
        const depth = -(px-x)*Math.sin(yaw)+(pz-z)*Math.cos(yaw)
        const vertical = (py-y)*Math.cos(pitch)-depth*Math.sin(pitch)
        assert.ok(Math.abs(horizontal)<.48*height*aspect && Math.abs(vertical)<.48*height,
          'Frame at '+t+' seconds, aspect '+aspect+', point '+[px,py,pz])
      }
    }
  }
})

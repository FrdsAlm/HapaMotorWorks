import * as T from 'three'

// One repeatable, mipmapped grain tile supplies fine grit and larger patches of
// dust. Sample in part-local coordinates so the surface travels with the arm.
function grain() {
  const bytes = new Uint8Array(128*128)
  let value = 31
  for (let i=0;i<bytes.length;i++) {
    value = (Math.imul(1664525,value)+1013904223)>>>0
    bytes[i] = value>>>24
  }
  const texture = new T.DataTexture(bytes,128,128,T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

// Keep all finishes in one draw call per moving assembly. The two attributes
// describe gloss and the amount of accumulated dirt, independently of colour.
export function workshopFinish() {
  const material = new T.MeshPhongMaterial({vertexColors:true})
  const noise = grain()
  material.onBeforeCompile = shader => {
    shader.uniforms.grain = {value:noise}
    const varying = `
      varying vec2 vFinish;
      varying vec3 vSurface;
      varying vec3 vWorld;
    `
    shader.vertexShader = varying+'attribute vec2 finish;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      vFinish = finish;
      vSurface = position;
      vWorld = (modelMatrix*vec4(position,1.0)).xyz;`)
    shader.fragmentShader = varying+'uniform sampler2D grain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 surfaceUV = vSurface.xy + vSurface.z * vec2(0.61,0.91);
        float grains = texture2D(grain,surfaceUV*0.63).r;
        float variation = texture2D(grain,surfaceUV*0.046).r;
        float grime = vFinish.y * (0.14+0.86*(1.0-smoothstep(0.0,1.6,vWorld.y)));
        float dust = grime * smoothstep(0.27,0.99,0.59*grains+0.41*variation);
        float gloss = vFinish.x * (1.0-dust);
        diffuseColor.rgb *= 1.0 + (grains-0.5)*vFinish.y*0.51;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.19,0.113,0.056),dust*0.48);
      `)
      .replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        material.specularColor = vec3(0.011+gloss*gloss*0.38);
        material.specularShininess = 9.0+gloss*67.0;
      `)
      .replace('#include <opaque_fragment>',`
        // Reflection of the cool sky and the narrow amber horizon, plus
        // contact darkening where the tyres and boots meet the ground.
        vec3 reflected = (vec4(reflect(vec3(0.0,0.0,-1.0),normal),0.0)*viewMatrix).xyz;
        float facing = clamp(1.0-normal.z,0.0,1.0);
        float rim = facing*facing;
        float sky = smoothstep(-0.15,0.82,reflected.y);
        vec3 environment = mix(vec3(0.037,0.022,0.016),vec3(0.30,0.366,0.46),sky);
        environment += vec3(1.0,0.5,0.16)*(1.0-smoothstep(0.0,0.14,abs(reflected.y-0.10)));
        outgoingLight += environment * (0.32*gloss*gloss+rim*(0.075+0.32*gloss));
        outgoingLight *= 0.54+0.46*smoothstep(-0.05,0.46,vWorld.y);
        #include <opaque_fragment>
      `)
  }
  return material
}

// Smoked glazing with a sky gradient, grazing highlights and faint reflections.
// The driver's face remains visible through the door before it swings open.
export function windowGlass() {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 world;
      varying vec3 n;
      void main() {
        world = (modelMatrix*vec4(position,1.0)).xyz;
        n = normalMatrix*normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader:`
      varying vec3 world;
      varying vec3 n;
      void main() {
        float edge = pow(1.0-abs(normalize(n).z),2.0);
        float horizon = world.y + world.x*0.21 + world.z*0.08;
        float sky = smoothstep(2.42,3.68,horizon);
        float band = smoothstep(3.05,3.11,horizon)*(1.0-smoothstep(3.11,3.50,horizon));
        vec3 colour = mix(vec3(0.004,0.017,0.024),vec3(0.20,0.34,0.40),sky);
        colour += band * vec3(0.13,0.115,0.09);
        gl_FragColor = vec4(colour,0.37+0.24*sky+edge*0.32);
        #include <colorspace_fragment>
      }`
  })
}

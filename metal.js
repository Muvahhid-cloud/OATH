// Small changes to the standard material: worn metal, and runes that light up one after another
const NOISE = `
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7)))*43758.5453); }
float noise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z); }`;

/** Scratches along the blade, and darker spots that reflect less */
export function wear(material, size, depth) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSpot;${NOISE}
        float scratch(vec3 p){ return noise3(p*vec3(95., 5., 95.)*${size.toFixed(2)})*.55 + noise3(p*vec3(31., 9., 31.)*${size.toFixed(2)})*.45; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float old = smoothstep(.42, .78, noise3(vSpot*3.1*${size.toFixed(2)})*.6 + noise3(vSpot*11.*${size.toFixed(2)})*.4);
        roughnessFactor = clamp(roughnessFactor + (scratch(vSpot) - .5)*.22 + old*.18, .06, 1.); diffuseColor.rgb *= 1. - old*.2;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float bump = scratch(vSpot); vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); float near = smoothstep(.05, .004, length(px));
        vec3 r1 = cross(py, normal), r2 = cross(normal, px); float area = dot(px, r1);
        normal = normalize(abs(area)*normal + sign(area)*(dFdx(bump)*r1 + dFdy(bump)*r2)*${depth.toFixed(4)}*near);`);
  };
  material.customProgramCacheKey = () => `wear${size},${depth}`;
}

/** Everything above the line `y` burns. The line itself is white hot. */
export function writing(material) {
  const line = { value: -20 };
  material.onBeforeCompile = (s) => {
    s.uniforms.line = line;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = (modelMatrix*vec4(position, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform float line;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= .035 + .965*smoothstep(line - .06, line + .03, vHigh) + 2.6*exp(-pow((vHigh - line - .08)*7., 2.));');
  };
  return line;
}

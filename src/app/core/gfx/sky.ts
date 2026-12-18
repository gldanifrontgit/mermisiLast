import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

export function makeSkyDome(radius: number, top: number, horizon: number, moonDir: Vector3): Mesh<SphereGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new Color(top) },
      uHorizon: { value: new Color(horizon) },
      uMoonDir: { value: moonDir.clone().normalize() },
      uLight: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uMoonDir;
      uniform float uLight;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y * 1.4 + 0.15, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.7));
        float m = max(dot(vDir, uMoonDir), 0.0);
        if (uLight > 0.5) {
          col = mix(col, vec3(0.98, 0.70, 0.56), pow(m, 5.0) * 0.45);
          col = mix(col, vec3(0.95, 0.47, 0.34), pow(m, 26.0) * 0.6);
        } else {
          col += vec3(0.55, 0.06, 0.03) * pow(m, 18.0) * 0.9;
          col += vec3(0.25, 0.02, 0.02) * pow(m, 4.0) * 0.35;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new Mesh(new SphereGeometry(radius, 32, 16), material);
}

export function setSkyPalette(dome: Mesh<SphereGeometry, ShaderMaterial>, top: number, horizon: number, light: boolean): void {
  const { uniforms } = dome.material;
  // The shader writes these straight to the screen, so keep them as plain sRGB values by day.
  (uniforms['uTop'].value as Color).set(top);
  (uniforms['uHorizon'].value as Color).set(horizon);
  if (light) {
    (uniforms['uTop'].value as Color).convertLinearToSRGB();
    (uniforms['uHorizon'].value as Color).convertLinearToSRGB();
  }
  uniforms['uLight'].value = light ? 1 : 0;
}

export interface BloodMoon extends Group {
  setLight(light: boolean): void;
}

export function makeBloodMoon(radius: number): BloodMoon {
  const group = new Group();
  const uLight = { value: 0 };
  const moon = new Mesh(
    new SphereGeometry(radius, 48, 32),
    new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uLight },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uLight;
        varying vec3 vNormal;
        varying vec3 vPos;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float noise(vec3 p) {
          vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        void main() {
          vec3 p = normalize(vPos) * 3.0;
          float n = noise(p) * 0.5 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.2;
          float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 2.0);
          vec3 base = mix(vec3(0.55, 0.03, 0.02), vec3(1.0, 0.32, 0.18), smoothstep(0.35, 0.75, n));
          base *= 0.75 + 0.35 * max(dot(vNormal, normalize(vec3(-0.4, 0.3, 1.0))), 0.0);
          base += vec3(1.0, 0.25, 0.1) * rim * 0.6;
          base = mix(base, base * 0.75 + vec3(0.24, 0.14, 0.11), uLight);
          gl_FragColor = vec4(base, 1.0);
        }
      `,
    }),
  );
  const halo = new Mesh(
    new PlaneGeometry(radius * 7, radius * 7),
    new ShaderMaterial({
      uniforms: { uLight },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uLight;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.25, d) * 0.55;
          gl_FragColor = uLight > 0.5 ? vec4(0.96, 0.48, 0.34, a * 0.8) : vec4(vec3(1.0, 0.18, 0.08) * a, a);
        }
      `,
    }),
  );
  halo.position.z = -radius * 0.5;
  group.add(halo, moon);
  return Object.assign(group, {
    setLight(light: boolean): void {
      uLight.value = light ? 1 : 0;
      halo.material.blending = light ? NormalBlending : AdditiveBlending;
    },
  });
}

export function makeStars(count: number, radius: number): Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random() * 0.5 + 0.5;
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) + 5;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  return new Points(
    geometry,
    new PointsMaterial({ color: 0xffd8c8, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.75, depthWrite: false }),
  );
}

export function makeLavaPlane(size: number): Mesh<PlaneGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLight: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uLight;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv * 14.0;
        float n = noise(p + uTime * 0.05) * 0.6 + noise(p * 2.7 - uTime * 0.08) * 0.4;
        float cracks = smoothstep(0.46, 0.5, n) * smoothstep(0.56, 0.5, n);
        float edge = smoothstep(0.5, 0.15, length(vUv - 0.5));
        vec3 col = vec3(1.0, 0.32, 0.05) * cracks * 1.6 + vec3(0.25, 0.03, 0.01) * n;
        col = mix(col, mix(vec3(0.86, 0.66, 0.58), vec3(0.95, 0.42, 0.16), cracks), uLight);
        gl_FragColor = vec4(col, edge * (0.35 + cracks));
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(size, size), material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

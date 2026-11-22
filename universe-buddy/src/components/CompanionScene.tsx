import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { scenePalette, useBuddy, type Mood } from '../lib/store';
import type { BreathSignal } from '../lib/breathing.ts';

const vertex=`uniform float uTime;uniform float uEnergy;varying vec3 vNormal;varying vec3 vPosition;void main(){vNormal=normalize(normalMatrix*normal);vec3 p=position;float wave=sin(p.x*3.0+uTime*.7)*sin(p.y*3.5-uTime*.55)*sin(p.z*3.0+uTime*.4);p+=normal*wave*(.045+uEnergy*.025);vPosition=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`;
const fragment=`uniform vec3 uA;uniform vec3 uB;uniform float uEnergy;varying vec3 vNormal;varying vec3 vPosition;void main(){float f=pow(1.-max(dot(normalize(vNormal),vec3(0.,0.,1.)),0.),2.);float mixv=clamp(vPosition.y*.5+.45+vPosition.x*.2,0.,1.);vec3 col=mix(uB,uA,mixv);col=mix(col,vec3(.95,.92,1.),f*.7);float spec=pow(max(dot(normalize(vNormal),normalize(vec3(-.6,1.,1.5))),0.),20.);col+=spec*.4;col*=.78+max(vNormal.z,0.)*.28+uEnergy*.11;gl_FragColor=vec4(col,1.);}`;

/**
 * One face per mood. The creature eases between these as the feeling in the chat changes.
 * It never follows the cursor: it stays put and only reacts to what is written.
 */
interface Face {
  brow: number; // inner-end lift (positive raises the inner ends: worried or sad)
  browY: number;
  eyeY: number; // eye height: small is sleepy, larger is wide and attentive
  mouthY: number; // positive smiles, negative frowns
  mouthX: number;
  tilt: number; // head tilt
  ear: number; // ear angle: smaller is perked up, larger is drooped
  blush: number;
  gaze: number; // eyes lower when sad
}
const faces: Record<Mood, Face> = {
  calm: { brow: 0, browY: 0.215, eyeY: 1, mouthY: 0.65, mouthX: 1, tilt: 0, ear: 0.55, blush: 0.26, gaze: 0 },
  happy: { brow: -0.08, browY: 0.245, eyeY: 1.05, mouthY: 1.3, mouthX: 1.5, tilt: -0.04, ear: 0.4, blush: 0.4, gaze: 0.01 },
  celebrating: { brow: -0.12, browY: 0.26, eyeY: 1.15, mouthY: 1.6, mouthX: 1.8, tilt: -0.07, ear: 0.3, blush: 0.5, gaze: 0.02 },
  concerned: { brow: 0.38, browY: 0.2, eyeY: 0.9, mouthY: -0.5, mouthX: 0.75, tilt: 0.12, ear: 0.85, blush: 0.18, gaze: -0.03 },
  listening: { brow: 0.16, browY: 0.235, eyeY: 1.12, mouthY: 0.2, mouthX: 0.65, tilt: 0.1, ear: 0.5, blush: 0.24, gaze: 0 },
  sleepy: { brow: 0.05, browY: 0.19, eyeY: 0.3, mouthY: 0.4, mouthX: 0.8, tilt: 0.06, ear: 0.75, blush: 0.3, gaze: -0.02 },
};

function Spirit({ reduced, energy, breath }: { reduced: boolean; energy: boolean; breath: BreathSignal | null }) {
  const breathRef = useRef<BreathSignal | null>(breath);
  breathRef.current = breath;
  const breathScale = useRef(1);
  const group = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Mesh>(null);
  const eyeR = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const browL = useRef<THREE.Mesh>(null);
  const browR = useRef<THREE.Mesh>(null);
  const earL = useRef<THREE.Mesh>(null);
  const earR = useRef<THREE.Mesh>(null);
  const cheekL = useRef<THREE.MeshBasicMaterial>(null);
  const cheekR = useRef<THREE.MeshBasicMaterial>(null);
  const mood = useBuddy(s => s.mood);
  const color = useBuddy(s => s.color);

  const targetA = useMemo(() => new THREE.Color(scenePalette(mood, color)[0]), [color, mood]);
  const targetB = useMemo(() => new THREE.Color(scenePalette(mood, color)[1]), [color, mood]);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uEnergy: { value: 0 }, uA: { value: targetA.clone() }, uB: { value: targetB.clone() } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const face = faces[mood];
    const ease = 1 - Math.exp(-delta * 3.2); // frame-rate independent easing between faces
    const approach = (from: number, to: number) => from + (to - from) * ease;

    // breathing guide (calm tools)
    const guide = breathRef.current;
    const breathTarget = guide ? (guide.phase === 'in' ? 1.14 : 0.9) : 1;
    const breathSeconds = guide ? (guide.phase === 'in' ? guide.inhale : guide.exhale) : 1.2;
    breathScale.current += (breathTarget - breathScale.current) * (1 - Math.exp(-delta / Math.max(0.4, breathSeconds * 0.4)));

    uniforms.uTime.value = reduced ? 0 : t;
    uniforms.uEnergy.value = THREE.MathUtils.lerp(uniforms.uEnergy.value, energy ? 1 : 0, 0.06);
    uniforms.uA.value.lerp(targetA, 0.04);
    uniforms.uB.value.lerp(targetB, 0.04);

    // body: gentle float, head tilt that follows the feeling, a slow blink-like squish now and then
    if (group.current && !reduced) {
      const g = group.current;
      g.position.y = Math.sin(t * 0.9) * 0.075;
      const tiltTarget = face.tilt + (energy ? -0.05 : Math.sin(t * 0.5) * 0.025);
      g.rotation.z = approach(g.rotation.z, tiltTarget);
      g.rotation.y = approach(g.rotation.y, 0); // always faces forward, never the cursor
      const pulse = 1 + Math.sin(t * (energy ? 2.7 : 1.3)) * (energy ? 0.035 : 0.018);
      const stretch = Math.sin(t * 0.27) > 0.994 ? 1.035 : 1;
      g.scale.set(pulse * breathScale.current, pulse * stretch * breathScale.current, pulse * breathScale.current);
    }

    // mouth: curve and width
    if (mouth.current) {
      const yawning = !reduced && Math.sin(t * 0.19) > 0.996;
      mouth.current.scale.y = approach(mouth.current.scale.y, yawning ? 2.8 : face.mouthY);
      mouth.current.scale.x = approach(mouth.current.scale.x, face.mouthX);
    }

    // eyes: a slow blink, with height and gaze set by the mood
    const blink = !reduced && Math.sin(t * 0.8) > 0.995;
    for (const [i, eye] of [eyeL, eyeR].entries()) {
      if (!eye.current) continue;
      eye.current.scale.y = approach(eye.current.scale.y, blink ? 0.1 : face.eyeY);
      eye.current.position.x = i === 0 ? -0.23 : 0.23;
      eye.current.position.y = approach(eye.current.position.y, 0.08 + face.gaze);
    }

    // brows: inner ends lift when worried or sad, lower and soften when sleepy
    for (const [i, brow] of [browL, browR].entries()) {
      if (!brow.current) continue;
      const side = i === 0 ? 1 : -1;
      brow.current.rotation.z = approach(brow.current.rotation.z, side * face.brow);
      brow.current.position.y = approach(brow.current.position.y, face.browY);
    }

    // ears perk up when happy and droop when low
    for (const [i, ear] of [earL, earR].entries()) {
      if (!ear.current) continue;
      const side = i === 0 ? 1 : -1;
      ear.current.rotation.z = approach(ear.current.rotation.z, side * face.ear);
    }

    // blush deepens with warmth
    for (const cheek of [cheekL, cheekR]) if (cheek.current) cheek.current.opacity = approach(cheek.current.opacity, face.blush);
  });

  const start = faces.calm;
  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1, 64, 48]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
      </mesh>
      <group position={[0, 0.05, 0]}>
        <mesh ref={eyeL} position={[-0.23, 0.08, 0.975]}>
          <sphereGeometry args={[0.047, 16, 16]} />
          <meshBasicMaterial color="#2a1722" />
        </mesh>
        <mesh ref={eyeR} position={[0.23, 0.08, 0.975]}>
          <sphereGeometry args={[0.047, 16, 16]} />
          <meshBasicMaterial color="#2a1722" />
        </mesh>
        <mesh ref={browL} position={[-0.23, start.browY, 0.985]}>
          <boxGeometry args={[0.15, 0.018, 0.01]} />
          <meshBasicMaterial color="#3a2330" transparent opacity={0.6} />
        </mesh>
        <mesh ref={browR} position={[0.23, start.browY, 0.985]}>
          <boxGeometry args={[0.15, 0.018, 0.01]} />
          <meshBasicMaterial color="#3a2330" transparent opacity={0.6} />
        </mesh>
        <mesh ref={mouth} position={[0, -0.12, 1.005]} rotation={[0, 0, Math.PI]} scale={[start.mouthX, start.mouthY, 1]}>
          <torusGeometry args={[0.075, 0.012, 8, 24, Math.PI]} />
          <meshBasicMaterial color="#3a2330" />
        </mesh>
        <mesh position={[-0.37, -0.04, 0.94]} scale={[1, 0.45, 0.3]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial ref={cheekL} transparent opacity={start.blush} color="#ff9a8a" />
        </mesh>
        <mesh position={[0.37, -0.04, 0.94]} scale={[1, 0.45, 0.3]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial ref={cheekR} transparent opacity={start.blush} color="#ff9a8a" />
        </mesh>
      </group>
      <mesh ref={earL} position={[-0.83, 0.69, 0]} rotation={[0, 0, start.ear]} scale={[0.22, 0.43, 0.2]}>
        <sphereGeometry args={[1, 24, 24]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
      </mesh>
      <mesh ref={earR} position={[0.83, 0.69, 0]} rotation={[0, 0, -start.ear]} scale={[0.22, 0.43, 0.2]}>
        <sphereGeometry args={[1, 24, 24]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
      </mesh>
    </group>
  );
}

export default function CompanionScene({ reduced, active, energy, breath = null }: { reduced: boolean; active: boolean; energy: boolean; breath?: BreathSignal | null }) {
  const low = typeof navigator !== 'undefined' && navigator.hardwareConcurrency <= 4;
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, low ? 1 : 1.5]}
      camera={{ position: [0, 0, 4.4], fov: 40 }}
      frameloop={active && !reduced ? 'always' : 'demand'}
      gl={{ alpha: true, antialias: !low, powerPreference: 'low-power' }}
    >
      <Spirit reduced={reduced} energy={energy} breath={breath} />
      {!reduced && <Sparkles count={low ? 16 : 38} scale={[4.7, 3.8, 2]} size={1.6} speed={0.22} color="#ffdcae" />}
    </Canvas>
  );
}

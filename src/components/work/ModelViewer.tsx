import { ContactShadows, Environment, Lightformer, useGLTF } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

import type { ModelName } from '#/data/experiences.ts';
import { useMediaQuery } from '#/hooks/useMediaQuery.ts';

// Draco and Meshopt are off: the GLBs are only quantized, and those decoders need WebAssembly,
// which the Content-Security-Policy blocks
const url = (model: ModelName) => `/models/${model}.glb`;
const useModel = (model: ModelName) => useGLTF(url(model), false, false);

/** Length of the sway that shows a model with no animation is 3D, in seconds. It plays once */
const SWAY = 4.5;

/** How long a new model stands still before its animation starts, in seconds */
const BEAT = 0.5;

/** A copy of a model in its first pose. A 3D object can only be in one scene at a time, so viewers
    can't share it. The heavy parts, its shapes and materials, aren't copied */
const useCopy = (model: ModelName) => {
  const { scene, animations } = useModel(model);
  const copy = useMemo(() => {
    const own = scene.clone();
    own.traverse((object) => {
      object.castShadow = true;
      object.receiveShadow = true;
    });
    return own;
  }, [scene]);
  return { scene: copy, animations };
};

/** The model's animation. It starts and ends on the pose in the still, and some stop partway, with
    a door open say, until they're told to carry on */
const useClip = ({ scene, animations }: ReturnType<typeof useCopy>) =>
  useMemo(() => {
    const clip = animations[0];
    if (!clip) return null;
    const mixer = new THREE.AnimationMixer(scene);
    mixer.clipAction(clip).play();
    // Set in scripts/blender/kit.py's models and exported on the root of each one
    const pause: unknown = scene.getObjectByName('rig')?.userData.pause;
    return {
      // Just short of the end, where the mixer would wrap around
      duration: clip.duration - 0.001,
      pause: typeof pause === 'number' ? pause : null,
      show: (time: number) => mixer.setTime(time),
    };
  }, [scene, animations]);

interface ModelProps {
  model: ModelName;
  angle: number;
  plays: number;
  onReady: (model: ModelName) => void;
}

const Model = ({ model, angle, plays, onReady }: ModelProps) => {
  const { scene, animations } = useCopy(model);
  const clip = useClip({ scene, animations });
  const invalidate = useThree((state) => state.invalidate);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const group = useRef<THREE.Group>(null);
  const turned = useRef(0);
  const age = useRef(clip ? SWAY : 0);
  const time = useRef(0);
  const goal = useRef(0);
  const wait = useRef(BEAT);

  // Each play runs the whole animation, or for one that stops partway, there and then back
  useEffect(() => {
    if (!clip) return;
    const { duration, pause } = clip;
    const finished = time.current >= duration;
    if (plays === 0) {
      time.current = 0;
      goal.current = 0;
    } else if (pause === null || plays % 2 === 1) {
      if (finished || pause === null) time.current = 0;
      goal.current = pause ?? duration;
    } else {
      // Asked to go back before it got there: rewind
      goal.current = time.current < pause ? 0 : duration;
    }
    clip.show(time.current);
  }, [clip, plays]);

  useEffect(() => onReady(model), [model, onReady]);

  // Frames are only drawn on demand: ask for one after every render, so a new angle shows
  useEffect(() => invalidate());

  useFrame((state, delta) => {
    if (!group.current) return;
    const step = Math.min(delta, 0.05);
    let sway = 0;
    if (!reduceMotion && age.current < SWAY) {
      age.current += step;
      sway = Math.sin(Math.min(age.current / SWAY, 1) * Math.PI * 2) * 0.32;
      if (angle !== 0) {
        // Being turned by hand: carry on from wherever the sway had got to
        turned.current += sway;
        sway = 0;
        age.current = SWAY;
      }
    }
    turned.current = reduceMotion ? angle : THREE.MathUtils.damp(turned.current, angle, 10, step);
    group.current.rotation.y = turned.current + sway;
    if (clip && time.current !== goal.current) {
      if (wait.current > 0) wait.current -= step;
      else {
        const left = goal.current - time.current;
        time.current += Math.sign(left) * Math.min(step, Math.abs(left));
        clip.show(time.current);
      }
    }
    const settled = Math.abs(turned.current - angle) < 0.001 && time.current === goal.current;
    if (!settled || (!reduceMotion && age.current < SWAY)) state.invalidate();
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
};

/** If the browser takes the WebGL context away, fail over to the still. A restored context would have
    lost its lighting, so the next model starts a fresh one instead */
const ContextGuard = () => {
  const canvas = useThree((state) => state.gl.domElement);
  const [lost, setLost] = useState(false);
  if (lost) throw new Error('WebGL context lost');
  useEffect(() => {
    const onLost = () => setLost(true);
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [canvas]);
  return null;
};

// Same camera, softboxes and tone curve as scripts/blender/build.py (Blender's x, y, z is x, -z, y
// here), so swapping a still for the live model doesn't visibly jump
const Studio = () => (
  <>
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#d4d6d9']} />
      <Lightformer
        intensity={7}
        position={[-1.5, 6.4, 1.6]}
        scale={[5, 5, 1]}
        target={[0, 0.8, 0]}
      />
      <Lightformer
        intensity={3}
        position={[4.2, 2.2, 4]}
        scale={[2.6, 4, 1]}
        target={[0, 0.8, 0]}
      />
      <Lightformer
        intensity={7}
        position={[2.6, 4.6, -3.4]}
        scale={[3, 1.4, 1]}
        target={[0, 0.8, 0]}
      />
    </Environment>
    {/* The key light again, as a point source: it's what lets parts of a model shade each other */}
    <directionalLight
      position={[-1.5, 6.4, 3.4]}
      intensity={2.2}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-radius={5}
      shadow-normalBias={0.02}
      shadow-bias={-0.0004}
    >
      <orthographicCamera attach="shadow-camera" args={[-1.8, 1.8, 2.2, -1.8, 1, 12]} />
    </directionalLight>
  </>
);

interface ModelViewerProps {
  model: ModelName;
  /** Changing it starts the model again from the front */
  visit?: number;
  /** Fetched ahead of time, for the role further down the page */
  next?: ModelName | undefined;
  /** How far the visitor has turned it, in radians */
  angle: number;
  /** How many times its animation has been set off */
  plays: number;
  /** Pauses rendering while off screen */
  visible: boolean;
  onReady: (model: ModelName) => void;
}

/** The live version of a still */
const ModelViewer = ({
  model,
  visit = 0,
  next,
  angle,
  plays,
  visible,
  onReady,
}: ModelViewerProps) => {
  useEffect(() => {
    if (next) useGLTF.preload(url(next), false, false);
  }, [next]);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={visible ? 'demand' : 'never'}
      camera={{ position: [0, 2.35, 8.6], fov: 18.5, near: 4, far: 16 }}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping }}
      onCreated={({ camera }) => camera.lookAt(0, 0.92, 0)}
      // What it's placed on handles the pointer
      style={{ pointerEvents: 'none' }}
    >
      <Studio />
      <ContextGuard />
      <Suspense fallback={null}>
        <Model
          key={`${model} ${visit}`}
          model={model}
          angle={angle}
          plays={plays}
          onReady={onReady}
        />
        <ContactShadows opacity={0.6} scale={6} blur={3} far={1.8} resolution={512} />
      </Suspense>
    </Canvas>
  );
};

export default ModelViewer;

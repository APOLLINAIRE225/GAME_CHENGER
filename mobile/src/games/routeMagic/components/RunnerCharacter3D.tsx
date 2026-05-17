import { GLView } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import * as THREE from 'three';
import { RouteMagicPlayerAction } from '../types';

type RunnerCharacter3DProps = {
  action: RouteMagicPlayerAction;
  speedLevel: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export default function RunnerCharacter3D({
  action,
  speedLevel,
  size = 108,
  style,
}: RunnerCharacter3DProps) {
  const actionRef = useRef<RouteMagicPlayerAction>(action);
  const speedRef = useRef(speedLevel);
  const mountedRef = useRef(true);

  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  useEffect(() => {
    speedRef.current = speedLevel;
  }, [speedLevel]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function onContextCreate(gl: any) {
    const renderer = new THREE.WebGLRenderer({
      context: gl,
      antialias: true,
      alpha: true,
      canvas: {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
        clientHeight: gl.drawingBufferHeight,
        clientWidth: gl.drawingBufferWidth,
      } as any,
    });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, gl.drawingBufferWidth / gl.drawingBufferHeight, 0.1, 1000);
    camera.position.set(0, 1.35, 6.4);
    camera.lookAt(0, 1.1, 0);

    const ambient = new THREE.AmbientLight(0x9dd7ff, 1.7);
    scene.add(ambient);

    const rimLight = new THREE.DirectionalLight(0x67e8f9, 1.9);
    rimLight.position.set(3, 5, 5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xa855f7, 1.3);
    fillLight.position.set(-4, 3, 2);
    scene.add(fillLight);

    const floorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(1.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.12,
      }),
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = -1.28;
    scene.add(floorGlow);

    const runner = new THREE.Group();
    scene.add(runner);

    const materials = {
      armor: new THREE.MeshStandardMaterial({
        color: 0x101828,
        metalness: 0.58,
        roughness: 0.28,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x16687d,
        metalness: 0.2,
        roughness: 0.32,
      }),
      glow: new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        emissive: 0x5b21b6,
        emissiveIntensity: 1.3,
        metalness: 0.12,
        roughness: 0.4,
      }),
    };

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.35, 0.56), materials.armor);
    torso.position.y = 0.5;
    runner.add(torso);

    const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.16), materials.accent);
    chestCore.position.set(0, 0.55, 0.3);
    runner.add(chestCore);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), materials.armor);
    head.position.y = 1.56;
    runner.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), materials.accent);
    visor.position.set(0, 1.56, 0.35);
    runner.add(visor);

    const shoulderLeft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), materials.glow);
    shoulderLeft.position.set(-0.62, 0.95, 0);
    runner.add(shoulderLeft);

    const shoulderRight = shoulderLeft.clone();
    shoulderRight.position.x = 0.62;
    runner.add(shoulderRight);

    const armLeft = new THREE.Group();
    armLeft.position.set(-0.54, 0.88, 0);
    runner.add(armLeft);
    const armLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.94, 0.22), materials.armor);
    armLeftMesh.position.y = -0.48;
    armLeft.add(armLeftMesh);

    const armRight = new THREE.Group();
    armRight.position.set(0.54, 0.88, 0);
    runner.add(armRight);
    const armRightMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.94, 0.22), materials.armor);
    armRightMesh.position.y = -0.48;
    armRight.add(armRightMesh);

    const legLeft = new THREE.Group();
    legLeft.position.set(-0.26, -0.1, 0);
    runner.add(legLeft);
    const legLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.08, 0.3), materials.armor);
    legLeftMesh.position.y = -0.54;
    legLeft.add(legLeftMesh);

    const legRight = new THREE.Group();
    legRight.position.set(0.26, -0.1, 0);
    runner.add(legRight);
    const legRightMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.08, 0.3), materials.armor);
    legRightMesh.position.y = -0.54;
    legRight.add(legRightMesh);

    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.54, 5), materials.glow);
    cloak.position.set(0, 0.22, -0.4);
    cloak.rotation.x = Math.PI;
    runner.add(cloak);

    const clock = new THREE.Clock();
    let raf = 0;

    const animate = () => {
      if (!mountedRef.current) return;
      raf = requestAnimationFrame(animate);

      const t = clock.getElapsedTime();
      const runSpeed = 4.2 + speedRef.current * 0.18;
      const stride = Math.sin(t * runSpeed);
      const bounce = Math.abs(Math.sin(t * runSpeed)) * 0.08;
      const currentAction = actionRef.current;

      let jumpLift = 0;
      let slideDrop = 0;
      let torsoTilt = 0;

      if (currentAction === 'jump') {
        jumpLift = 0.72;
        torsoTilt = -0.18;
      } else if (currentAction === 'slide') {
        slideDrop = -0.42;
        torsoTilt = 0.42;
      }

      runner.position.y = bounce + jumpLift + slideDrop;
      runner.rotation.x = torsoTilt;
      runner.rotation.y = Math.sin(t * 1.1) * 0.05;

      armLeft.rotation.x = stride * 0.9 - torsoTilt * 0.3;
      armRight.rotation.x = -stride * 0.9 - torsoTilt * 0.3;
      legLeft.rotation.x = -stride * 0.72;
      legRight.rotation.x = stride * 0.72;

      cloak.rotation.z = Math.sin(t * 3.4) * 0.08;
      cloak.rotation.x = Math.PI + Math.abs(stride) * 0.1;
      floorGlow.scale.setScalar(1 + Math.abs(stride) * 0.06);
      chestCore.scale.y = 0.94 + Math.abs(stride) * 0.12;
      visor.scale.x = 0.92 + Math.abs(stride) * 0.08;

      renderer.render(scene, camera);
      gl.endFrameEXP();
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }

  return (
    <View style={[s.wrap, { width: size, height: size + 28 }, style]}>
      <GLView style={s.gl} onContextCreate={onContextCreate} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gl: {
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
  },
});

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { PoseData } from '../hooks/usePoseTracking';

interface ZaraAvatarProps {
  poseData: PoseData | null;
  containerRef: React.RefObject<HTMLDivElement>;
  isStreaming: boolean;
}

/**
 * Avatar 3D "Zara" qui suit les mouvements du corps et des mains
 * Utilise Three.js pour le rendu
 */
export function ZaraAvatar3D({ poseData, containerRef, isStreaming }: ZaraAvatarProps) {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const avatarRef = useRef<THREE.Group | null>(null);
  const animationIdRef = useRef<number>();

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialiser la scène Three.js
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    // Caméra
    const camera = new THREE.PerspectiveCamera(
      75,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.z = 2;
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lumière
    const light = new THREE.PointLight(0xffffff, 1, 100);
    light.position.set(5, 5, 7);
    scene.add(light);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    // Créer l'avatar Zara (simplifié)
    const createZaraAvatar = () => {
      const group = new THREE.Group();

      // Tête (sphère)
      const headGeometry = new THREE.SphereGeometry(0.3, 32, 32);
      const headMaterial = new THREE.MeshPhongMaterial({ color: 0xf4a460 }); // Skin tone
      const head = new THREE.Mesh(headGeometry, headMaterial);
      head.position.y = 0.6;
      head.name = 'head';
      group.add(head);

      // Yeux
      const eyeGeometry = new THREE.SphereGeometry(0.08, 16, 16);
      const eyeMaterial = new THREE.MeshPhongMaterial({ color: 0x000000 });

      const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
      leftEye.position.set(-0.1, 0.75, 0.25);
      group.add(leftEye);

      const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
      rightEye.position.set(0.1, 0.75, 0.25);
      group.add(rightEye);

      // Bouche (simple ligne)
      const mouthGeometry = new THREE.BufferGeometry();
      const mouthVertices = new Float32Array([
        -0.1, 0.5, 0.25,
        0.1, 0.5, 0.25,
      ]);
      mouthGeometry.setAttribute('position', new THREE.BufferAttribute(mouthVertices, 3));
      const mouthMaterial = new THREE.LineBasicMaterial({ color: 0x8b0000 });
      const mouth = new THREE.Line(mouthGeometry, mouthMaterial);
      group.add(mouth);

      // Torse (cube)
      const torsoGeometry = new THREE.BoxGeometry(0.4, 0.5, 0.2);
      const torsoMaterial = new THREE.MeshPhongMaterial({ color: 0x4169e1 }); // Bleu
      const torso = new THREE.Mesh(torsoGeometry, torsoMaterial);
      torso.position.y = 0.1;
      torso.name = 'torso';
      group.add(torso);

      // Bras gauche
      const leftArmGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 16);
      const armMaterial = new THREE.MeshPhongMaterial({ color: 0xf4a460 });
      const leftArm = new THREE.Mesh(leftArmGeometry, armMaterial);
      leftArm.position.set(-0.3, 0.3, 0);
      leftArm.rotation.z = Math.PI / 6;
      leftArm.name = 'leftArm';
      group.add(leftArm);

      // Bras droit
      const rightArm = new THREE.Mesh(leftArmGeometry, armMaterial);
      rightArm.position.set(0.3, 0.3, 0);
      rightArm.rotation.z = -Math.PI / 6;
      rightArm.name = 'rightArm';
      group.add(rightArm);

      // Jambes
      const legGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 16);
      const legMaterial = new THREE.MeshPhongMaterial({ color: 0x2f4f4f }); // Pantalon

      const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
      leftLeg.position.set(-0.15, -0.5, 0);
      leftLeg.name = 'leftLeg';
      group.add(leftLeg);

      const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
      rightLeg.position.set(0.15, -0.5, 0);
      rightLeg.name = 'rightLeg';
      group.add(rightLeg);

      scene.add(group);
      return group;
    };

    const avatar = createZaraAvatar();
    avatarRef.current = avatar;

    // Mettre à jour l'avatar selon la pose
    const updateAvatarPose = () => {
      if (!poseData?.body || !avatar) return;

      const keypoints = poseData.body.keypoints;
      const bodyMap: { [key: number]: string } = {
        0: 'head', // Nose
        11: 'leftShoulder',
        12: 'rightShoulder',
        13: 'leftElbow',
        14: 'rightElbow',
        15: 'leftWrist',
        16: 'rightWrist',
        23: 'leftHip',
        24: 'rightHip',
        25: 'leftKnee',
        26: 'rightKnee',
      };

      // Mettre à jour rotation de la tête basée sur la pose
      const head = avatar.getObjectByName('head');
      if (head && keypoints[0]) {
        const nose = keypoints[0];
        // Rotations basées sur la position du nez (haut/bas, gauche/droite)
        head.rotation.x = (nose.y - 0.5) * 0.5; // Incliner la tête vers l'avant/arrière
        head.rotation.y = (nose.x - 0.5) * 0.5; // Tourner la tête gauche/droite
      }

      // Mettre à jour les bras
      const leftArm = avatar.getObjectByName('leftArm');
      const rightArm = avatar.getObjectByName('rightArm');

      if (leftArm && keypoints[13] && keypoints[15]) {
        const elbow = keypoints[13];
        const wrist = keypoints[15];
        const angleX = Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x);
        leftArm.rotation.z = -angleX - Math.PI / 2;
      }

      if (rightArm && keypoints[14] && keypoints[16]) {
        const elbow = keypoints[14];
        const wrist = keypoints[16];
        const angleX = Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x);
        rightArm.rotation.z = -angleX + Math.PI / 2;
      }
    };

    // Animation loop
    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);

      if (poseData) {
        updateAvatarPose();
      }

      // Rotation lente si pas de pose
      if (!poseData?.body) {
        avatar.rotation.y += 0.005;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Handle window resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      if (containerRef.current && renderer.domElement.parentNode === containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [containerRef]);

  // Mettre à jour la pose en temps réel
  useEffect(() => {
    if (!avatarRef.current || !poseData) return;

    const torso = avatarRef.current.getObjectByName('torso');
    if (torso && poseData.body) {
      // Oscillation légère basée sur la confiance de la détection
      const confidence = poseData.body.score;
      torso.scale.y = 0.9 + confidence * 0.1;
    }
  }, [poseData]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: isStreaming ? '#0a0e27' : '#1a1a2e',
      }}
    />
  );
}

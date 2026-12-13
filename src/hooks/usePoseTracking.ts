import { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';

export interface PoseKeypoint {
  x: number;
  y: number;
  z?: number;
  score: number;
}

export interface BodyPose {
  keypoints: PoseKeypoint[];
  score: number;
  timestamp: number;
}

export interface HandPose {
  landmarks: Array<[number, number, number]>;
  handedness: 'Right' | 'Left';
  score: number;
  timestamp: number;
}

export interface PoseData {
  body: BodyPose | null;
  leftHand: HandPose | null;
  rightHand: HandPose | null;
}

/**
 * Hook pour tracker le corps et les mains en temps réel via caméra
 * Utilise TensorFlow.js models (BlazePose + HandPose)
 */
export function usePoseTracking(videoRef: React.RefObject<HTMLVideoElement>) {
  const [poseData, setPoseData] = useState<PoseData>({
    body: null,
    leftHand: null,
    rightHand: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const poseDetectorRef = useRef<any>(null);
  const handsDetectorRef = useRef<any>(null);
  const animationIdRef = useRef<number>();

  useEffect(() => {
    const initializeTracking = async () => {
      try {
        setIsLoading(true);

        // Initialiser TensorFlow.js
        await tf.ready();
        try {
          await tf.setBackend('webgl');
        } catch {
          // Fallback to CPU si WebGL non disponible
          await tf.setBackend('cpu');
        }

        // Charger les modèles TensorFlow
        const poseDetection = await import('@tensorflow-models/pose-detection');
        const handPoseDetection = await import('@tensorflow-models/hand-pose-detection');

        // Initialiser Pose detector (BlazePose)
        poseDetectorRef.current = await poseDetection.createDetector(
          poseDetection.SupportedModels.BlazePose,
          {
            runtime: 'tfjs',
            enableSmoothing: true,
            modelType: 'full',
          }
        );

        // Initialiser Hand detector
        handsDetectorRef.current = await handPoseDetection.createDetector(
          handPoseDetection.SupportedModels.MediaPipeHands,
          {
            runtime: 'tfjs',
          }
        );

        setIsLoading(false);
        startTracking();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur d\'initialisation';
        console.error('Tracking error:', err);
        setError(`Impossible charger les modèles: ${message}`);
        setIsLoading(false);
      }
    };

    const startTracking = () => {
      const detect = async () => {
        if (!videoRef.current || !poseDetectorRef.current) {
          animationIdRef.current = requestAnimationFrame(detect);
          return;
        }

        try {
          const now = Date.now();

          // Détecter la pose
          const poseResults = await poseDetectorRef.current.estimatePoses(videoRef.current);
          const bodyPose = poseResults[0]
            ? {
                keypoints: poseResults[0].keypoints.map((kp: any) => ({
                  x: kp.x,
                  y: kp.y,
                  z: kp.z,
                  score: kp.score || 0.5,
                })),
                score: 1,
                timestamp: now,
              }
            : null;

          // Détecter les mains
          const handResults =
            (await handsDetectorRef.current?.estimateHands(videoRef.current, false)) || [];
          let leftHand: HandPose | null = null;
          let rightHand: HandPose | null = null;

          handResults.forEach((hand: any) => {
            const handData: HandPose = {
              landmarks: hand.keypoints.map((kp: any) => [kp.x, kp.y, kp.z || 0]),
              handedness: hand.handedness as 'Right' | 'Left',
              score: hand.score || 0.5,
              timestamp: now,
            };

            if (hand.handedness === 'Left') leftHand = handData;
            else rightHand = handData;
          });

          setPoseData({
            body: bodyPose,
            leftHand,
            rightHand,
          });
        } catch (err) {
          console.error('Erreur tracking:', err);
        }

        animationIdRef.current = requestAnimationFrame(detect);
      };

      animationIdRef.current = requestAnimationFrame(detect);
    };

    initializeTracking();

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [videoRef]);

  return {
    poseData,
    isLoading,
    error,
  };
}

import { useEffect, useRef, useState, useCallback } from 'react';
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
 * Utilise MediaPipe Pose + Hand Tracking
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
        await tf.setBackend('webgl');

        // Charger les modèles MediaPipe (utiliser via un worker pour perf)
        // Pour simplifié, on utilise TensorFlow BlazePose (alternatif léger)
        const mediapipe = await import('@mediapipe/tasks-web');

        // Initialiser Pose detector
        poseDetectorRef.current = await mediapipe.PoseLandmarker.createFromOptions(
          mediapipe.FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm'
          ),
          {
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker_full.task',
              delegate: 'GPU',
            },
            numPoses: 1,
            runningMode: 'VIDEO',
          }
        );

        // Initialiser Hand detector
        handsDetectorRef.current = await mediapipe.HandLandmarker.createFromOptions(
          mediapipe.FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm'
          ),
          {
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker.task',
              delegate: 'GPU',
            },
            numHands: 2,
            runningMode: 'VIDEO',
          }
        );

        setIsLoading(false);
        startTracking();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur d\'initialisation';
        setError(`Impossible charger les modèles: ${message}`);
        setIsLoading(false);
      }
    };

    const startTracking = () => {
      const detect = async (now: number) => {
        if (!videoRef.current || !poseDetectorRef.current || !handsDetectorRef.current) {
          animationIdRef.current = requestAnimationFrame(detect);
          return;
        }

        try {
          // Détecter la pose
          const poseResults = poseDetectorRef.current.detectForVideo(videoRef.current, now);
          const bodyPose = poseResults.landmarks[0] ? {
            keypoints: poseResults.landmarks[0].map((kp: any) => ({
              x: kp.x,
              y: kp.y,
              z: kp.z,
              score: kp.visibility || 0.5,
            })),
            score: 1,
            timestamp: now,
          } : null;

          // Détecter les mains
          const handResults = handsDetectorRef.current.detectForVideo(videoRef.current, now);
          let leftHand: HandPose | null = null;
          let rightHand: HandPose | null = null;

          handResults.landmarks.forEach((landmarks: any[], i: number) => {
            const hand: HandPose = {
              landmarks: landmarks.map(lm => [lm.x, lm.y, lm.z]),
              handedness: handResults.handedness[i].displayName as 'Right' | 'Left',
              score: handResults.handedness[i].score,
              timestamp: now,
            };

            if (hand.handedness === 'Left') leftHand = hand;
            else rightHand = hand;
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

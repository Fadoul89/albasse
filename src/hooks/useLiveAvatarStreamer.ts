/**
 * Hook complet pour gérer le streaming live avatar
 * Combine le tracking, l'avatar et le streaming
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { tiktokLiveStreamer, StreamStats } from '../lib/tiktokLiveStreamer';
import {
  getStreamKey,
  saveStreamSession,
  updateStreamSessionStatus,
  validateStreamKey,
  recordStreamMetrics,
} from '../lib/api/tiktokRtmpApi';

interface UseLiveAvatarStreamerOptions {
  userId: string;
  onError?: (error: string) => void;
  onStatusChange?: (status: 'idle' | 'starting' | 'streaming' | 'stopping' | 'error') => void;
}

interface UseLiveAvatarStreamerReturn {
  status: 'idle' | 'starting' | 'streaming' | 'stopping' | 'error';
  stats: StreamStats;
  streamKey: string;
  error: string | null;
  startStream: (canvas: HTMLCanvasElement, audioStream?: MediaStream) => Promise<void>;
  stopStream: () => Promise<void>;
  setQuality: (quality: 'low' | 'medium' | 'high') => void;
  isStreaming: boolean;
}

export function useLiveAvatarStreamer(options: UseLiveAvatarStreamerOptions): UseLiveAvatarStreamerReturn {
  const { userId, onError, onStatusChange } = options;

  const [status, setStatus] = useState<'idle' | 'starting' | 'streaming' | 'stopping' | 'error'>('idle');
  const [stats, setStats] = useState<StreamStats>({
    bitrate: 0,
    fps: 0,
    frameCount: 0,
    droppedFrames: 0,
    connectionTime: 0,
  });
  const [streamKey, setStreamKey] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const statsIntervalRef = useRef<NodeJS.Timeout>();
  const metricsIntervalRef = useRef<NodeJS.Timeout>();
  const streamStartTimeRef = useRef<number>(0);

  const updateStatus = useCallback(
    (newStatus: typeof status) => {
      setStatus(newStatus);
      onStatusChange?.(newStatus);
    },
    [onStatusChange]
  );

  const handleError = useCallback(
    (message: string) => {
      setError(message);
      updateStatus('error');
      onError?.(message);
    },
    [onError, updateStatus]
  );

  // Charger la clé de stream au montage
  useEffect(() => {
    const loadStreamKey = async () => {
      try {
        const key = await getStreamKey(userId);
        setStreamKey(key);
      } catch (err) {
        handleError('Impossible charger la clé de stream');
      }
    };

    loadStreamKey();
  }, [userId, handleError]);

  // Monitorer les stats
  useEffect(() => {
    if (status !== 'streaming') return;

    statsIntervalRef.current = setInterval(() => {
      const currentStats = tiktokLiveStreamer.getStats();
      setStats(currentStats);
    }, 1000);

    return () => {
      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
      }
    };
  }, [status]);

  // Enregistrer les métriques dans Supabase
  useEffect(() => {
    if (status !== 'streaming' || !streamKey) return;

    metricsIntervalRef.current = setInterval(async () => {
      const currentStats = tiktokLiveStreamer.getStats();
      try {
        await recordStreamMetrics(streamKey, {
          fps: currentStats.fps,
          bitrate: currentStats.bitrate,
          frameCount: currentStats.frameCount,
          droppedFrames: currentStats.droppedFrames,
          connectionTime: currentStats.connectionTime,
        });
      } catch (err) {
        console.error('Erreur enregistrement métriques:', err);
      }
    }, 5000); // Enregistrer toutes les 5 secondes

    return () => {
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current);
      }
    };
  }, [status, streamKey]);

  const startStream = useCallback(
    async (canvas: HTMLCanvasElement, audioStream?: MediaStream) => {
      if (status === 'streaming' || status === 'starting') {
        handleError('Un stream est déjà en cours');
        return;
      }

      if (!streamKey) {
        handleError('Clé de stream indisponible');
        return;
      }

      try {
        setError(null);
        updateStatus('starting');

        // Valider la clé de stream
        const isValid = await validateStreamKey(streamKey, userId);
        if (!isValid) {
          handleError('Clé de stream invalide');
          return;
        }

        // Initialiser le streamer
        await tiktokLiveStreamer.initialize({
          serverUrl: 'rtmp://live-xx.tiktok.com/live/',
          streamKey,
          title: 'Zara Live Avatar',
          description: 'Découvrez les produits avec notre assistant virtuel',
        });

        // Démarrer le stream
        await tiktokLiveStreamer.start(canvas, audioStream);

        // Enregistrer le début de session
        await saveStreamSession(userId, streamKey);
        await updateStreamSessionStatus(streamKey, 'active');

        streamStartTimeRef.current = Date.now();
        updateStatus('streaming');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        handleError(`Erreur démarrage stream: ${message}`);
      }
    },
    [status, streamKey, userId, handleError, updateStatus]
  );

  const stopStream = useCallback(async () => {
    if (status !== 'streaming') {
      handleError('Aucun stream en cours');
      return;
    }

    try {
      setError(null);
      updateStatus('stopping');

      // Arrêter le streamer
      await tiktokLiveStreamer.stop();

      // Calculer la durée
      const duration = Math.round((Date.now() - streamStartTimeRef.current) / 1000);

      // Mettre à jour le statut dans Supabase
      await updateStreamSessionStatus(streamKey, 'ended', {
        total_duration: duration,
        bitrate_avg: stats.bitrate,
      });

      setStats({
        bitrate: 0,
        fps: 0,
        frameCount: 0,
        droppedFrames: 0,
        connectionTime: 0,
      });

      updateStatus('idle');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      handleError(`Erreur arrêt stream: ${message}`);
    }
  }, [status, streamKey, stats.bitrate, handleError, updateStatus]);

  const setQuality = useCallback((quality: 'low' | 'medium' | 'high') => {
    if (status === 'streaming') {
      tiktokLiveStreamer.setQuality(quality);
    }
  }, [status]);

  return {
    status,
    stats,
    streamKey,
    error,
    startStream,
    stopStream,
    setQuality,
    isStreaming: status === 'streaming',
  };
}

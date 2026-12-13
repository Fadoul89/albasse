import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Camera, useCameraPermissions } from 'expo-camera';
import { usePoseTracking } from '../hooks/usePoseTracking';
import { ZaraAvatar3D } from '../components/ZaraAvatar3D';
import { tiktokLiveStreamer, StreamStats } from '../lib/tiktokLiveStreamer';

const { width, height } = Dimensions.get('window');

interface LiveAvatarScreenProps {
  userId: string;
  onClose: () => void;
}

/**
 * Écran principal pour streamer l'avatar Zara en direct sur TikTok
 */
export function LiveAvatarScreen({ userId, onClose }: LiveAvatarScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const avatarContainerRef = useRef<HTMLDivElement>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const [streamKey, setStreamKey] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [stats, setStats] = useState<StreamStats>({
    bitrate: 0,
    fps: 0,
    frameCount: 0,
    droppedFrames: 0,
    connectionTime: 0,
  });
  const [quality, setQuality] = useState<'low' | 'medium' | 'high'>('medium');
  const [error, setError] = useState<string>('');

  const { poseData, isLoading: isPoseLoading, error: poseError } = usePoseTracking(videoRef);

  // Initialiser la caméra
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  // Charger la clé de stream depuis Supabase
  useEffect(() => {
    const loadStreamKey = async () => {
      try {
        // TODO: Récupérer depuis Supabase
        const key = `${userId}_${Date.now()}`;
        setStreamKey(key);
      } catch (err) {
        setError('Impossible charger la clé de stream');
      }
    };

    loadStreamKey();
  }, [userId]);

  // Monitorer les stats du stream
  useEffect(() => {
    if (!isStreaming) return;

    const monitor = setInterval(() => {
      setStats(tiktokLiveStreamer.getStats());
    }, 1000);

    return () => clearInterval(monitor);
  }, [isStreaming]);

  // Démarrer le streaming
  const handleStartStream = async () => {
    if (!streamKey) {
      setError('Clé de stream manquante');
      return;
    }

    try {
      setError('');

      // Initialiser le streamer TikTok
      await tiktokLiveStreamer.initialize({
        serverUrl: 'rtmp://live-xx.tiktok.com/live/',
        streamKey,
        title: 'Zara Live Shopping',
        description: 'Découvrez les dernières collections avec Zara',
      });

      // Capturer l'audio du micro (optionnel)
      let audioStream: MediaStream | undefined;
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        console.warn('Pas de micro disponible');
      }

      // Démarrer le stream depuis le canvas
      if (canvasRef.current) {
        await tiktokLiveStreamer.start(canvasRef.current, audioStream);
        setIsStreaming(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(`Impossible démarrer le stream: ${message}`);
    }
  };

  // Arrêter le streaming
  const handleStopStream = async () => {
    try {
      await tiktokLiveStreamer.stop();
      setIsStreaming(false);
      setStats({
        bitrate: 0,
        fps: 0,
        frameCount: 0,
        droppedFrames: 0,
        connectionTime: 0,
      });
    } catch (err) {
      setError('Erreur arrêt du stream');
    }
  };

  // Changer la qualité
  const handleQualityChange = (newQuality: 'low' | 'medium' | 'high') => {
    setQuality(newQuality);
    tiktokLiveStreamer.setQuality(newQuality);
  };

  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Caméra requise pour les lives</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Autoriser la caméra</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Video caméra cachée (tracking facial) */}
      <Camera
        ref={videoRef as any}
        style={styles.hiddenCamera}
        type="front"
        ratio="16:9"
      />

      {/* Avatar 3D */}
      <View style={styles.avatarContainer}>
        <div style={styles.avatarWrapper}>
          <div ref={avatarContainerRef} style={styles.avatarCanvas} />

          {/* Canvas pour capturer l'avatar */}
          <canvas
            ref={canvasRef}
            style={{ display: 'none' }}
            width={1280}
            height={720}
          />

          <ZaraAvatar3D
            poseData={poseData}
            containerRef={avatarContainerRef}
            isStreaming={isStreaming}
          />
        </div>
      </View>

      {/* Overlay avec contrôles */}
      <View style={styles.overlay}>
        {/* Info stream */}
        {isStreaming && (
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>FPS</Text>
              <Text style={styles.statValue}>{stats.fps}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Débit</Text>
              <Text style={styles.statValue}>
                {(stats.bitrate / 1000).toFixed(1)} Mbps
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Latence</Text>
              <Text style={styles.statValue}>{stats.connectionTime.toFixed(0)}ms</Text>
            </View>
          </View>
        )}

        {/* Boutons contrôle */}
        <View style={styles.controlsContainer}>
          {/* Qualité */}
          <View style={styles.qualityGroup}>
            {(['low', 'medium', 'high'] as const).map((q) => (
              <TouchableOpacity
                key={q}
                style={[
                  styles.qualityButton,
                  quality === q && styles.qualityButtonActive,
                ]}
                onPress={() => handleQualityChange(q)}
                disabled={isStreaming}
              >
                <Text
                  style={[
                    styles.qualityButtonText,
                    quality === q && styles.qualityButtonTextActive,
                  ]}
                >
                  {q === 'low' ? '480p' : q === 'medium' ? '720p' : '1080p'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Bouton Start/Stop */}
          <TouchableOpacity
            style={[styles.mainButton, isStreaming && styles.mainButtonStop]}
            onPress={isStreaming ? handleStopStream : handleStartStream}
          >
            <Text style={styles.mainButtonText}>
              {isStreaming ? '🔴 STOP' : '🎥 LIVE'}
            </Text>
          </TouchableOpacity>

          {/* Bouton fermer */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Messages d'erreur */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Statut */}
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusDot,
              isStreaming && styles.statusDotLive,
              isPoseLoading && styles.statusDotLoading,
            ]}
          />
          <Text style={styles.statusText}>
            {isPoseLoading
              ? 'Initialisation...'
              : isStreaming
              ? '🔴 EN DIRECT'
              : 'Prêt'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  hiddenCamera: {
    display: 'none',
  },
  avatarContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  avatarWrapper: {
    flex: 1,
    position: 'relative',
  },
  avatarCanvas: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 15,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    padding: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00ff00',
  },
  controlsContainer: {
    gap: 12,
  },
  qualityGroup: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  qualityButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  qualityButtonActive: {
    backgroundColor: '#4169e1',
    borderColor: '#4169e1',
  },
  qualityButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  qualityButtonTextActive: {
    color: '#fff',
  },
  mainButton: {
    backgroundColor: '#ff3b3b',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  mainButtonStop: {
    backgroundColor: '#8b0000',
  },
  mainButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#666',
  },
  statusDotLive: {
    backgroundColor: '#ff3b3b',
    animationKeyframes: 'pulse',
  },
  statusDotLoading: {
    backgroundColor: '#ffa500',
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: 'rgba(255, 59, 59, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  errorText: {
    color: '#fff',
    fontSize: 14,
  },
});

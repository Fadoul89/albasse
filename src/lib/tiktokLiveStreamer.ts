/**
 * Service de streaming vers TikTok Live
 * Gère la connexion RTMP et l'encodage du flux vidéo
 */

export interface TikTokLiveConfig {
  serverUrl: string; // rtmp://live-xx.tiktok.com/live/
  streamKey: string; // Clé unique pour le stream
  title: string;
  description: string;
}

export interface StreamStats {
  bitrate: number; // kb/s
  fps: number;
  frameCount: number;
  droppedFrames: number;
  connectionTime: number; // ms
}

class TikTokLiveStreamer {
  private config: TikTokLiveConfig | null = null;
  private pc: RTCPeerConnection | null = null;
  private mediaStream: MediaStream | null = null;
  private stats: StreamStats = {
    bitrate: 0,
    fps: 0,
    frameCount: 0,
    droppedFrames: 0,
    connectionTime: 0,
  };
  private isStreaming = false;
  private canvasStream: MediaStream | null = null;
  private audioStream: MediaStream | null = null;

  /**
   * Initialiser le streamer avec la config TikTok
   */
  async initialize(config: TikTokLiveConfig) {
    this.config = config;

    // Créer une RTCPeerConnection pour le streaming RTMP
    // Note: Pour vrai RTMP, on aurait besoin d'une passerelle (ex: FFmpeg, Wowza)
    // Pour la démo, on utilise WebRTC->RTMP bridge

    const peerConfig: RTCConfiguration = {
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302'] },
        { urls: ['stun:stun1.l.google.com:19302'] },
      ],
    };

    this.pc = new RTCPeerConnection(peerConfig);

    this.pc.onconnectionstatechange = () => {
      console.log('Connection state:', this.pc?.connectionState);
      if (this.pc?.connectionState === 'disconnected' ||
          this.pc?.connectionState === 'failed') {
        this.stop();
      }
    };

    this.pc.onicecandidate = async (event) => {
      if (event.candidate) {
        // Envoyer ICE candidate au serveur RTMP
        await this.sendIceCandidate(event.candidate);
      }
    };
  }

  /**
   * Démarrer le streaming avec le canvas (avatar)
   */
  async start(canvas: HTMLCanvasElement, audioStream?: MediaStream) {
    if (!this.config || !this.pc) {
      throw new Error('Streamer non initialisé');
    }

    try {
      this.isStreaming = true;

      // Capturer le canvas (avatar)
      const canvasStream = canvas.captureStream(60); // 60 FPS
      this.canvasStream = canvasStream;

      // Ajouter les tracks audio si fourni
      if (audioStream) {
        this.audioStream = audioStream;
        const audioTracks = audioStream.getAudioTracks();
        for (const track of audioTracks) {
          this.pc.addTrack(track, audioStream);
        }
      }

      // Ajouter les tracks vidéo
      const videoTracks = canvasStream.getVideoTracks();
      for (const track of videoTracks) {
        // Configurer les contraintes de qualité vidéo
        const settings = track.getSettings();
        await track.applyConstraints({
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 60 },
        } as MediaTrackConstraints);

        this.pc.addTrack(track, canvasStream);
      }

      // Créer une offre SDP
      const offer = await this.pc.createOffer({
        offerToReceiveAudio: false,
        offerToReceiveVideo: true,
      });

      await this.pc.setLocalDescription(offer);

      // Envoyer l'offre au serveur RTMP
      const answer = await this.sendOffer(offer);
      if (answer) {
        await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
      }

      // Commencer à tracker les stats
      this.startStatsMonitoring();

      console.log('Stream démarré avec succès');
      return true;
    } catch (error) {
      this.isStreaming = false;
      console.error('Erreur démarrage stream:', error);
      throw error;
    }
  }

  /**
   * Arrêter le streaming
   */
  async stop() {
    if (!this.isStreaming) return;

    this.isStreaming = false;

    // Fermer les tracks
    if (this.canvasStream) {
      this.canvasStream.getTracks().forEach(track => track.stop());
    }

    if (this.pc) {
      this.pc.getSenders().forEach(sender => {
        if (sender.track) {
          sender.track.stop();
        }
      });
      this.pc.close();
      this.pc = null;
    }

    console.log('Stream arrêté');
  }

  /**
   * Envoyer l'offre SDP au serveur RTMP
   */
  private async sendOffer(offer: RTCSessionDescription): Promise<RTCSessionDescription | null> {
    if (!this.config) return null;

    try {
      // Créer une signature authentifiée (TODO: implémenter auth avec Supabase)
      const response = await fetch('/api/tiktok/rtmp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'offer',
          sdp: offer.sdp,
          streamKey: this.config.streamKey,
          title: this.config.title,
        }),
      });

      if (!response.ok) {
        throw new Error(`Erreur serveur: ${response.status}`);
      }

      const data = await response.json();
      return new RTCSessionDescription({
        type: 'answer',
        sdp: data.sdp,
      });
    } catch (error) {
      console.error('Erreur envoi offre:', error);
      return null;
    }
  }

  /**
   * Envoyer un ICE candidate au serveur
   */
  private async sendIceCandidate(candidate: RTCIceCandidate) {
    if (!this.config) return;

    try {
      await fetch('/api/tiktok/ice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          candidate: candidate.candidate,
          sdpMLineIndex: candidate.sdpMLineIndex,
          sdpMid: candidate.sdpMid,
          streamKey: this.config.streamKey,
        }),
      });
    } catch (error) {
      console.error('Erreur envoi ICE:', error);
    }
  }

  /**
   * Monitorer les stats du stream
   */
  private startStatsMonitoring() {
    if (!this.pc) return;

    const monitor = async () => {
      try {
        const stats = await this.pc?.getStats();

        stats?.forEach(report => {
          if (report.type === 'outbound-rtp' && report.kind === 'video') {
            const prevFrames = this.stats.frameCount;
            this.stats.frameCount = report.framesSent || 0;
            this.stats.droppedFrames = report.framesDropped || 0;
            this.stats.fps = Math.round((this.stats.frameCount - prevFrames) / 1000 * 1000);
          }

          if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            this.stats.bitrate = Math.round(report.availableOutgoingBitrate || 0 / 1000);
            this.stats.connectionTime = report.currentRoundTripTime * 1000;
          }
        });
      } catch (error) {
        console.error('Erreur stats:', error);
      }

      if (this.isStreaming) {
        setTimeout(monitor, 1000);
      }
    };

    monitor();
  }

  /**
   * Obtenir les stats en temps réel
   */
  getStats(): StreamStats {
    return { ...this.stats };
  }

  /**
   * Vérifier si le stream est actif
   */
  isActive(): boolean {
    return this.isStreaming;
  }

  /**
   * Changer la qualité du stream
   */
  async setQuality(preset: 'low' | 'medium' | 'high') {
    if (!this.pc) return;

    const qualitySettings = {
      low: { width: 640, height: 360, frameRate: 30, maxBitrate: 1000000 },
      medium: { width: 1280, height: 720, frameRate: 60, maxBitrate: 2500000 },
      high: { width: 1920, height: 1080, frameRate: 60, maxBitrate: 5000000 },
    };

    const settings = qualitySettings[preset];

    // Appliquer les contraintes aux senders vidéo
    this.pc.getSenders().forEach(async (sender) => {
      if (sender.track?.kind === 'video') {
        try {
          await sender.track.applyConstraints({
            width: { ideal: settings.width },
            height: { ideal: settings.height },
            frameRate: { ideal: settings.frameRate },
          } as MediaTrackConstraints);
        } catch (error) {
          console.error('Erreur qualité:', error);
        }
      }
    });
  }
}

export const tiktokLiveStreamer = new TikTokLiveStreamer();

/**
 * API pour gérer la connexion RTMP avec TikTok Live
 * Cette API sert de relais entre le client WebRTC et le serveur RTMP de TikTok
 */

import { supabase } from '../supabase';

export interface StreamSession {
  id: string;
  user_id: string;
  stream_key: string;
  status: 'pending' | 'active' | 'ended';
  started_at: string;
  ended_at?: string;
  viewer_count: number;
  total_duration: number; // en secondes
  bitrate_avg: number;
}

/**
 * Récupérer la clé de stream de l'utilisateur
 */
export async function getStreamKey(userId: string): Promise<string> {
  try {
    const { data, error } = await supabase
      .from('stream_sessions')
      .select('stream_key')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();

    if (error || !data) {
      // Créer une nouvelle clé de stream
      const newKey = generateStreamKey(userId);
      await saveStreamSession(userId, newKey);
      return newKey;
    }

    return data.stream_key;
  } catch (err) {
    console.error('Erreur récupération clé stream:', err);
    const newKey = generateStreamKey(userId);
    await saveStreamSession(userId, newKey);
    return newKey;
  }
}

/**
 * Sauvegarder une session de stream
 */
export async function saveStreamSession(
  userId: string,
  streamKey: string
): Promise<StreamSession | null> {
  try {
    const { data, error } = await supabase
      .from('stream_sessions')
      .insert({
        user_id: userId,
        stream_key: streamKey,
        status: 'pending',
        viewer_count: 0,
      })
      .select()
      .single();

    if (error) {
      console.error('Erreur sauvegarde session:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Erreur:', err);
    return null;
  }
}

/**
 * Mettre à jour le statut d'une session
 */
export async function updateStreamSessionStatus(
  streamKey: string,
  status: 'active' | 'ended',
  stats?: { viewer_count?: number; bitrate_avg?: number; total_duration?: number }
) {
  try {
    const updateData: any = { status };

    if (stats?.viewer_count !== undefined) {
      updateData.viewer_count = stats.viewer_count;
    }
    if (stats?.bitrate_avg !== undefined) {
      updateData.bitrate_avg = stats.bitrate_avg;
    }
    if (stats?.total_duration !== undefined) {
      updateData.total_duration = stats.total_duration;
    }
    if (status === 'ended') {
      updateData.ended_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('stream_sessions')
      .update(updateData)
      .eq('stream_key', streamKey);

    if (error) {
      console.error('Erreur mise à jour session:', error);
    }
  } catch (err) {
    console.error('Erreur:', err);
  }
}

/**
 * Récupérer les stats d'une session
 */
export async function getSessionStats(streamKey: string): Promise<StreamSession | null> {
  try {
    const { data, error } = await supabase
      .from('stream_sessions')
      .select('*')
      .eq('stream_key', streamKey)
      .single();

    if (error) {
      console.error('Erreur récupération stats:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Erreur:', err);
    return null;
  }
}

/**
 * Générer une clé de stream sécurisée
 */
function generateStreamKey(userId: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `${userId}_${timestamp}_${random}`;
}

/**
 * Authentifier une requête de streaming
 * Cette fonction valide que le requêteur est bien propriétaire du stream
 */
export async function validateStreamKey(
  streamKey: string,
  userId: string
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('stream_sessions')
      .select('user_id')
      .eq('stream_key', streamKey)
      .eq('user_id', userId)
      .single();

    return !error && !!data;
  } catch (err) {
    return false;
  }
}

/**
 * Enregistrer les métriques du stream
 */
export async function recordStreamMetrics(
  streamKey: string,
  metrics: {
    fps: number;
    bitrate: number;
    frameCount: number;
    droppedFrames: number;
    connectionTime: number;
  }
) {
  try {
    const { error } = await supabase
      .from('stream_metrics')
      .insert({
        stream_key: streamKey,
        fps: metrics.fps,
        bitrate: metrics.bitrate,
        frame_count: metrics.frameCount,
        dropped_frames: metrics.droppedFrames,
        connection_time: metrics.connectionTime,
        recorded_at: new Date().toISOString(),
      });

    if (error) {
      console.error('Erreur enregistrement métriques:', error);
    }
  } catch (err) {
    console.error('Erreur:', err);
  }
}

/**
 * Lister les sessions actives de l'utilisateur
 */
export async function getActiveStreams(userId: string): Promise<StreamSession[]> {
  try {
    const { data, error } = await supabase
      .from('stream_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('started_at', { ascending: false });

    if (error) {
      console.error('Erreur récupération streams:', error);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('Erreur:', err);
    return [];
  }
}

/**
 * Lister l'historique des streams
 */
export async function getStreamHistory(userId: string, limit = 10): Promise<StreamSession[]> {
  try {
    const { data, error } = await supabase
      .from('stream_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Erreur historique:', error);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('Erreur:', err);
    return [];
  }
}

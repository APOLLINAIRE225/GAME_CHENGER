import client from './client';

export function getYouTubeTasks() {
  return client.get('/youtube-tasks');
}

export function getYouTubeTask(taskId: string) {
  return client.get(`/youtube-tasks/${taskId}`);
}

export function openYouTubeTask(taskId: string, body: object) {
  return client.post(`/youtube-tasks/${taskId}/open`, body);
}

export function heartbeatYouTubeTask(taskId: string, body: object) {
  return client.post(`/youtube-tasks/${taskId}/heartbeat`, body);
}

export function verifyYouTubeTask(taskId: string, body: object) {
  return client.post(`/youtube-tasks/${taskId}/verify`, body);
}

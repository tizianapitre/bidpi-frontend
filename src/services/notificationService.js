import api from './api';

export const getNotifications = async () => {
  const response = await api.get('/api/me/notifications');
  return response.data;
};

export const markNotificationAsRead = async (notificationId) => {
  const response = await api.post(`/api/me/notifications/${notificationId}/read`);
  return response.data;
};

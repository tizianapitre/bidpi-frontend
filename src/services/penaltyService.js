import api from './api';

export const getPenalties = async () => {
  const response = await api.get('/api/me/penalties');
  return response.data;
};

export const getPenalty = async (penaltyId) => {
  const response = await api.get(`/api/me/penalties/${penaltyId}`);
  return response.data;
};

export const payPenalty = async (penaltyId) => {
  const response = await api.post(`/api/me/penalties/${penaltyId}/pay`);
  return response.data;
};

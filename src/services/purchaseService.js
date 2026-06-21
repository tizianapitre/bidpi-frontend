import api from './api';

export const listPurchases = async () => {
  const response = await api.get('/api/me/purchases');
  return response.data;
};

export const getPurchase = async (purchaseId) => {
  const response = await api.get(`/api/me/purchases/${purchaseId}`);
  return response.data;
};

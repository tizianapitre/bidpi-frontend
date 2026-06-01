import api from './api';

export const getPaymentMethods = async () => {
  const response = await api.get('/api/me/payment-methods');
  return response.data;
};

export const deletePaymentMethod = async (paymentMethodId) => {
  const response = await api.delete(`/api/me/payment-methods/${paymentMethodId}`);
  return response.data;
};

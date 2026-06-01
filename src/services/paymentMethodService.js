import api from './api';

export const getPaymentMethods = async () => {
  const response = await api.get('/api/me/payment-methods');
  return response.data;
};

export const deletePaymentMethod = async (paymentMethodId) => {
  const response = await api.delete(`/api/me/payment-methods/${paymentMethodId}`);
  return response.data;
};

export const createCreditCard = async (data) => {
  const response = await api.post('/api/me/payment-methods/credit-cards', data);
  return response.data;
};

export const createBankAccount = async (data) => {
  const response = await api.post('/api/me/payment-methods/bank-accounts', data);
  return response.data;
};

export const createCertifiedCheck = async ({ chequeImagen }) => {
  const formData = new FormData();
  formData.append('chequeImagen', {
    uri: chequeImagen.uri,
    type: chequeImagen.mimeType ?? 'image/jpeg',
    name: chequeImagen.fileName ?? 'cheque.jpg',
  });
  const response = await api.post('/api/me/payment-methods/certified-checks', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

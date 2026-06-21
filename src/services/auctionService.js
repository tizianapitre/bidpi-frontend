import api from './api';

export const listAuctions = async ({ estado, moneda, page = 0, size = 10 } = {}) => {
  const params = { page, size };
  if (estado) params.estado = estado;
  if (moneda) params.moneda = moneda;
  const response = await api.get('/api/auctions', { params });
  return response.data; // { content, page, size, totalElements }
};

export const getAuction = async (auctionId) => {
  const response = await api.get(`/api/auctions/${auctionId}`);
  return response.data;
};

export const getCatalog = async (auctionId) => {
  const response = await api.get(`/api/auctions/${auctionId}/catalog`);
  return response.data; // { auctionId, catalogId, descripcion, items }
};

export const getCatalogItem = async (auctionId, itemId) => {
  const response = await api.get(`/api/auctions/${auctionId}/catalog/${itemId}`);
  return response.data;
};

export const getCurrentItem = async (auctionId) => {
  const response = await api.get(`/api/auctions/${auctionId}/current-item`);
  return response.data;
};

export const getMyAuctionHistory = async () => {
  const response = await api.get('/api/me/auctions/history');
  return response.data;
};

export const getMyRegisteredAuctions = async () => {
  const response = await api.get('/api/me/auctions/registered');
  return response.data;
};

// En el backend el endpoint es /register (el PDF lo llama /join)
export const joinAuction = async (auctionId, medioPagoId) => {
  const response = await api.post(`/api/auctions/${auctionId}/register`, { medioPagoId });
  return response.data;
};

// Endpoint POST /bid — no implementado en backend todavía
export const placeBid = async (auctionId, { itemCatalogoId, importe, medioPagoId }) => {
  const response = await api.post(`/api/auctions/${auctionId}/bid`, {
    itemCatalogoId,
    importe,
    medioPagoId,
  });
  return response.data;
};

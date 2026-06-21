import api from './api';

const normalizeCatalogItem = (item) => ({
  ...item,
  id: item.id ?? item.itemId,
  nombre: item.nombre ?? item.nombreItem,
  artista: item.artista ?? item.artistaDiseniador,
  año: item.año ?? (item.fechaCreacion ? Number(item.fechaCreacion.slice(0, 4)) : null),
});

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
  return {
    ...response.data,
    items: (response.data.items || []).map(normalizeCatalogItem),
  };
};

export const getCatalogItem = async (auctionId, itemId) => {
  const response = await api.get(`/api/auctions/${auctionId}/catalog/${itemId}`);
  return normalizeCatalogItem(response.data);
};

export const getCurrentItem = async (auctionId) => {
  const response = await api.get(`/api/auctions/${auctionId}/current-item`);
  return response.data;
};

export const connectToLiveAuction = async (auctionId) => {
  const response = await api.post(`/api/auctions/${auctionId}/live/connect`);
  return response.data;
};

export const disconnectFromLiveAuction = async (auctionId) => {
  const response = await api.post(`/api/auctions/${auctionId}/live/disconnect`);
  return response.data;
};

export const abandonLiveAuction = async (auctionId) => {
  const response = await api.post(`/api/auctions/${auctionId}/live/abandon`);
  return response.data;
};

export const checkCurrentItemEligibility = async (auctionId) => {
  const response = await api.post(`/api/auctions/${auctionId}/current-item/eligibility`);
  return response.data;
};

export const getBidHistory = async (auctionId, itemId) => {
  const response = await api.get(`/api/auctions/${auctionId}/catalog/${itemId}/bids`);
  return response.data;
};

export const getLatestAuctionResult = async (auctionId) => {
  const response = await api.get(`/api/auctions/${auctionId}/last-result`);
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

export const placeBid = async (auctionId, { importe }) => {
  const response = await api.post(`/api/auctions/${auctionId}/bids`, { importe });
  return response.data;
};

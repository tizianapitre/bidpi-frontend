import api from './api';

const appendImage = (form, key, asset, fallbackName) => {
  form.append(key, {
    uri: asset.uri,
    name: asset.fileName || fallbackName,
    type: asset.mimeType || 'image/jpeg',
  });
};

export const createSaleRequest = async ({
  nombreItem,
  descripcion,
  datosHistoricos,
  fechaCreacionBien,
  declaraPropiedad,
  origenLicitoDeclarado,
  aceptaDevolucionConCargo,
  fotos,
  acreditacionOrigen,
}) => {
  const form = new FormData();
  form.append('nombreItem', nombreItem);
  form.append('descripcion', descripcion);
  if (datosHistoricos) form.append('datosHistoricos', datosHistoricos);
  if (fechaCreacionBien) form.append('fechaCreacionBien', fechaCreacionBien);
  form.append('declaraPropiedad', String(declaraPropiedad));
  form.append('origenLicitoDeclarado', String(origenLicitoDeclarado));
  form.append('aceptaDevolucionConCargo', String(aceptaDevolucionConCargo));

  fotos.forEach((foto, index) => appendImage(form, 'fotos', foto, `foto-${index + 1}.jpg`));
  if (acreditacionOrigen) {
    appendImage(form, 'acreditacionOrigen', acreditacionOrigen, 'acreditacion-origen.jpg');
  }

  const response = await api.post('/api/me/sale-requests', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const listSaleRequests = async () => {
  const response = await api.get('/api/me/sale-requests');
  return response.data;
};

export const acceptSaleConditions = async (solicitudVentaId) => {
  const response = await api.post(`/api/me/sale-requests/${solicitudVentaId}/accept-conditions`);
  return response.data;
};

export const rejectSaleConditions = async (solicitudVentaId) => {
  const response = await api.post(`/api/me/sale-requests/${solicitudVentaId}/reject-conditions`);
  return response.data;
};

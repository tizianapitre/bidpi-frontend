import api from './api';

export const login = async (email, password) => {
  const response = await api.post('/api/auth/login', { email, password });
  return response.data; // { user, authenticated, token, tokenType, expiresAt }
};

export const registerStep1 = async ({ documento, nombre, direccion, numeroPais, email, fotoFrente, fotoDorso }) => {
  const form = new FormData();
  form.append('documento', documento);
  form.append('nombre', nombre);
  if (direccion) form.append('direccion', direccion);
  form.append('numeroPais', String(numeroPais));
  form.append('email', email);
  form.append('fotoDocumentoFrente', {
    uri: fotoFrente.uri,
    name: fotoFrente.fileName || 'frente.jpg',
    type: fotoFrente.mimeType || 'image/jpeg',
  });
  form.append('fotoDocumentoDorso', {
    uri: fotoDorso.uri,
    name: fotoDorso.fileName || 'dorso.jpg',
    type: fotoDorso.mimeType || 'image/jpeg',
  });
  const response = await api.post('/api/auth/register-step1', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data; // { message, clienteId, estado }
};

export const registerStep2 = async (clienteId, password) => {
  const response = await api.post('/api/auth/register-step2', { clienteId, password });
  return response.data; // { message }
};

export const getMe = async () => {
  const response = await api.get('/api/me');
  return response.data;
};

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
  return response.data; // { message, solicitudId, clienteId (null en step1), estado }
};

// POST /api/auth/registration-status
// Body: { email }
// Response: { status, clienteId, email, motivoRechazo }
// status: 'PENDING_APPROVAL' | 'PENDING_PASSWORD_SETUP' | 'ACTIVE' | 'REJECTED' | 'NOT_FOUND'
export const checkRegistrationStatus = async (email) => {
  const response = await api.post('/api/auth/registration-status', { email });
  return response.data;
};

// POST /api/auth/validate-code
// Body: { email, codigo }
// Valida el código de 6 dígitos antes de crear la contraseña.
// Devuelve 200 si es válido, 400 si es incorrecto, 409 si ya fue usado o se agotaron los intentos.
export const validateCode = async (email, codigo) => {
  const response = await api.post('/api/auth/validate-code', { email, codigo });
  return response.data; // { message }
};

// POST /api/auth/register-step2
// Body: { email, codigo, password }
// El 'codigo' es el código de 6 dígitos enviado por email al usuario cuando admin aprueba.
export const registerStep2 = async (email, codigo, password) => {
  const response = await api.post('/api/auth/register-step2', { email, codigo, password });
  return response.data; // { message }
};

export const getMe = async () => {
  const response = await api.get('/api/me');
  return response.data;
};

import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY              = '@bidpi_token';
const USER_KEY               = '@bidpi_user';
const PENDING_EMAIL_KEY      = '@bidpi_pending_email';
const PENDING_CLIENTEID_KEY  = '@bidpi_pending_clienteid';
const PENDING_CODE_KEY       = '@bidpi_pending_code';
const REGISTRATION_STEP_KEY  = '@bidpi_registration_step';
// Foto de perfil
const PROFILE_PHOTO_URI_PREFIX = '@bidpi_profile_photo_uri:';

// ─── Sesión autenticada ───────────────────────────────────────────────────────
export const saveToken = (token) => AsyncStorage.setItem(TOKEN_KEY, token);
export const getToken  = ()      => AsyncStorage.getItem(TOKEN_KEY);
export const removeToken = ()    => AsyncStorage.removeItem(TOKEN_KEY);

export const saveUser = (user) => AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
export const getUser  = async () => {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
};
export const removeUser = () => AsyncStorage.removeItem(USER_KEY);



const profilePhotoKey = (userId) => `${PROFILE_PHOTO_URI_PREFIX}${userId}`;

export const saveProfilePhotoUri = (userId, uri) =>
  AsyncStorage.setItem(profilePhotoKey(userId), uri);

export const getProfilePhotoUri = (userId) =>
  AsyncStorage.getItem(profilePhotoKey(userId));

export const removeProfilePhotoUri = (userId) =>
  AsyncStorage.removeItem(profilePhotoKey(userId));



export const clearSession = () => AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);

// ─── Flujo de registro ────────────────────────────────────────────────────────
// Pasos posibles: 'pending_validation' | 'account_validated' |
//                 'verification_code'  | 'create_password'   |
//                 'payment_methods'    | null (flujo completo)

export const savePendingEmail     = (email) => AsyncStorage.setItem(PENDING_EMAIL_KEY, email);
export const getPendingEmail      = ()      => AsyncStorage.getItem(PENDING_EMAIL_KEY);
export const removePendingEmail   = ()      => AsyncStorage.removeItem(PENDING_EMAIL_KEY);

export const savePendingClienteId = (id)   => AsyncStorage.setItem(PENDING_CLIENTEID_KEY, String(id));
export const getPendingClienteId  = async () => {
  const raw = await AsyncStorage.getItem(PENDING_CLIENTEID_KEY);
  return raw ? Number(raw) : null;
};
export const removePendingClienteId = () => AsyncStorage.removeItem(PENDING_CLIENTEID_KEY);

export const savePendingCode   = (code) => AsyncStorage.setItem(PENDING_CODE_KEY, code);
export const getPendingCode    = ()     => AsyncStorage.getItem(PENDING_CODE_KEY);
export const removePendingCode = ()     => AsyncStorage.removeItem(PENDING_CODE_KEY);

export const saveRegistrationStep   = (step) => AsyncStorage.setItem(REGISTRATION_STEP_KEY, step);
export const getRegistrationStep    = ()     => AsyncStorage.getItem(REGISTRATION_STEP_KEY);
export const removeRegistrationStep = ()     => AsyncStorage.removeItem(REGISTRATION_STEP_KEY);

export const clearRegistrationState = () =>
  AsyncStorage.multiRemove([PENDING_EMAIL_KEY, PENDING_CLIENTEID_KEY, PENDING_CODE_KEY, REGISTRATION_STEP_KEY]);

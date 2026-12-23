export type LocalUser = {
  userId: string;
  displayName: string;
  email: string;
  fullName: string | null;
};

/**
 * Perfil local explícito para execução offline/Android com SQLite local.
 * Não simula cabeçalhos oai-authenticated-* nem extrai cookies de sessões privadas.
 * A integração em nuvem (Supabase Auth) permanece disponível em ReaderConnection.
 */
const LOCAL_OFFLINE_USER: LocalUser = {
  userId: 'local-offline-device',
  displayName: 'Dispositivo Local (Offline)',
  email: 'offline@estudapro.local',
  fullName: 'Dispositivo Local (Offline)',
};

export async function getChatGPTUser(): Promise<LocalUser | null> {
  return LOCAL_OFFLINE_USER;
}

export async function requireChatGPTUser(): Promise<LocalUser> {
  return LOCAL_OFFLINE_USER;
}

export function chatGPTSignInPath(): string {
  return '/#conectar';
}

export function chatGPTSignOutPath(): string {
  return '/';
}

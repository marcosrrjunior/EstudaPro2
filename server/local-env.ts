import { localBucket, type LocalBucket } from './local-bucket';
import type { DB } from '@/lib/repository';

export interface LocalServerEnv {
  DB: DB | null;
  BUCKET: LocalBucket;
  OPENAI_API_KEY?: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
}

/**
 * Ambiente de execução local compatível com os contratos originais do EstudaPro.
 * Mantém chaves de IA estritamente no servidor (process.env) e não substitui
 * NVIDIA/OpenAI por outros provedores automaticamente.
 */
export const env: LocalServerEnv = {
  DB: null,
  BUCKET: localBucket,
  get OPENAI_API_KEY() {
    return process.env.OPENAI_API_KEY;
  },
  get NVIDIA_API_KEY() {
    return process.env.NVIDIA_API_KEY;
  },
  get NVIDIA_MODEL() {
    return process.env.NVIDIA_MODEL;
  },
};

export function setActiveLocalDB(db: DB) {
  env.DB = db;
}

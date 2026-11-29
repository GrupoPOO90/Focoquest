import { requireNativeModule } from 'expo-modules-core';

export type CategoriaAndroid = 'DISTRACAO' | 'PRODUTIVIDADE' | 'ESSENCIAL';

export interface AppInstalado {
  nome: string;
  pacoteAndroid: string;
  iconeUri: string;
}

export interface StatusNativo {
  acessoUso: boolean;
  acessibilidade: boolean;
}

export interface UsoAndroid {
  pacoteAndroid: string;
  minutos: number;
}

interface FocoQuestBlockerNative {
  getLaunchableApps(): AppInstalado[];
  getBlockedSites(): string[];
  getBlockedKeywords?(): string[];
  getStatus(): StatusNativo;
  getTodayUsageStats(): UsoAndroid[];
  configure(apiBaseUrl: string, mappingsJson: string, blockedSitesJson: string): void;
  configureBlockedKeywords?(blockedKeywordsJson: string): void;
  openUsageAccessSettings(): void;
  openAccessibilitySettings(): void;
}

let modulo: FocoQuestBlockerNative | null = null;
try {
  modulo = requireNativeModule<FocoQuestBlockerNative>('FocoquestBlocker');
} catch {
  // Expo Go não inclui módulos locais. A tela informa que é preciso instalar o development build.
}

export const blockerDisponivel = modulo !== null;
export default modulo;

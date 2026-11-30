import { IconeFontAwesome, type NomeDoIcone } from './IconeFontAwesome';
import type { SituacaoDoApp } from '../tipos';

const ICONES: Partial<Record<string, NomeDoIcone>> = {
  instagram: 'instagram',
  tiktok: 'music',
  youtube: 'youtube',
  jogo: 'gamepad',
  notion: 'fileText',
  kindle: 'book',
  anki: 'graduationCap',
  telefone: 'phone',
  mensagens: 'comment',
  'android:com.google.android.apps.docs': 'cloud',
};

export function IconeDeApp({ app }: { app: SituacaoDoApp }) {
  if (app.id === 'x') return <span aria-hidden="true">𝕏</span>;
  return <IconeFontAwesome nome={ICONES[app.id] ?? 'thLarge'} />;
}

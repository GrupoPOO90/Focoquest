// Toasts (avisos de meta e erros) e banner de alarme de horário de pico.
import { IconeFontAwesome } from './IconeFontAwesome';

export interface Toast {
  id: number;
  texto: string;
  tipo: 'aviso' | 'bloqueio' | 'sucesso';
}

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="toasts">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tipo}`}>
          {toast.texto}
        </div>
      ))}
    </div>
  );
}

interface PropsDoBanner {
  nomeDoApp: string;
  horario: string;
  aoFechar: () => void;
}

export function BannerDeAlarme({ nomeDoApp, horario, aoFechar }: PropsDoBanner) {
  return (
    <div className="banner-alarme" role="alert">
      <span className="banner-icone"><IconeFontAwesome nome="bell" /></span>
      <div className="banner-texto">
        <strong>{horario} · Horário de pico</strong>
        <span>Você costuma abrir o {nomeDoApp} agora. Que tal fazer outra coisa?</span>
      </div>
      <button className="banner-fechar" onClick={aoFechar} aria-label="Fechar">
        ×
      </button>
    </div>
  );
}

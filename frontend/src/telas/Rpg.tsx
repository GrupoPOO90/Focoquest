// Tela RPG: personagem (M4), missões e conquistas (M5), loja e inventário (M4).
import { useState } from 'react';
import { api } from '../api';
import { Segmentos, TituloDeSecao } from '../componentes/Controles';
import { IconeFontAwesome, type NomeDoIcone } from '../componentes/IconeFontAwesome';
import { IconeDoItem, Sprite } from '../componentes/Sprite';
import { duracao, useDados, type PropsDeTela } from '../contexto';
import type { Conquista, Item, ItemDoInventario, Missao, Personagem } from '../tipos';
import { BarraDeStatus, progressoDoNivel } from './Principal';

type Aba = 'missoes' | 'conquistas' | 'loja';

export function Rpg(props: PropsDeTela) {
  const { versao, mostrarErro } = props;
  const personagem = useDados(() => api.personagem(), [versao], mostrarErro);
  const loja = useDados(() => api.inventario(), [versao], mostrarErro);
  const [aba, setAba] = useState<Aba>('missoes');
  const equipados = (loja?.inventario ?? []).filter((item) => item.equipado).map((item) => item.id);

  return (
    <div className="tela">
      <h1>Seu herói</h1>
      {personagem ? (
        <CartaoGrandeDoPersonagem personagem={personagem} equipados={equipados} />
      ) : (
        <p className="texto-suave">Carregando…</p>
      )}

      <Segmentos
        opcoes={[
          { valor: 'missoes', rotulo: 'Missões' },
          { valor: 'conquistas', rotulo: 'Conquistas' },
          { valor: 'loja', rotulo: 'Loja' },
        ]}
        valor={aba}
        aoMudar={setAba}
      />

      {aba === 'missoes' && <Missoes {...props} />}
      {aba === 'conquistas' && <Conquistas {...props} />}
      {aba === 'loja' && personagem && loja && (
        <Loja {...props} personagem={personagem} inventario={loja.inventario} />
      )}
    </div>
  );
}

function CartaoGrandeDoPersonagem({ personagem, equipados }: { personagem: Personagem; equipados: string[] }) {
  const xp = progressoDoNivel(personagem);
  return (
    <div className="cartao heroi">
      <div className="heroi-sprite">
        <Sprite estagio={personagem.estagio} equipados={equipados} tamanho={150} />
      </div>
      <div className="heroi-info">
        <div className="heroi-titulo">
          <strong>Nível {personagem.nivel}</strong>
          <span className="selo-texto destaque">{personagem.estagio}</span>
          {personagem.exausto && <span className="selo-texto bloqueio">Exausto</span>}
        </div>
        <BarraDeStatus rotulo="XP" valor={xp.atual} maximo={xp.custo} cor="var(--destaque)" />
        <span className="texto-suave">
          Faltam {personagem.xpParaProximoNivel} XP para o nível {personagem.nivel + 1}
        </span>
        <span className="texto-suave">
          XP hoje: {personagem.xpHoje}/{personagem.limiteDiarioDeXp}
        </span>
        <BarraDeStatus
          rotulo="HP"
          valor={personagem.hp}
          maximo={100}
          cor={personagem.hp <= 30 ? 'var(--bloqueio)' : 'var(--sucesso)'}
        />
        <span className="moedas grande"><IconeFontAwesome nome="money" /> {personagem.moedas} moedas</span>
        {personagem.exausto && (
          <span className="texto-suave">Exausto: ganha metade do XP até recuperar 30 HP.</span>
        )}
      </div>
    </div>
  );
}

// ---------- Missões ----------
function Missoes({ agora, versao, mostrarErro }: PropsDeTela) {
  const missoes = useDados(() => api.missoes(), [versao], mostrarErro);
  if (missoes === null) return <p className="texto-suave">Carregando…</p>;
  return (
    <>
      <TituloDeSecao>Do dia</TituloDeSecao>
      {missoes.diarias.map((missao) => (
        <CartaoDeMissao key={missao.id} missao={missao} agora={agora} />
      ))}
      <TituloDeSecao>Da semana</TituloDeSecao>
      {missoes.semanais.map((missao) => (
        <CartaoDeMissao key={missao.id} missao={missao} agora={agora} />
      ))}
    </>
  );
}

function tempoRestante(fim: string, agora: number): string {
  const minutos = Math.max(0, Math.floor((Date.parse(fim) - agora) / 60000));
  if (minutos >= 48 * 60) return `${Math.floor(minutos / (24 * 60))} dias`;
  return duracao(minutos);
}

function CartaoDeMissao({ missao, agora }: { missao: Missao; agora: number }) {
  const porcentagem = Math.min(100, (missao.progresso / missao.alvo) * 100);
  const sim_nao = missao.alvo === 1;
  return (
    <div className={`cartao missao ${missao.estado.toLowerCase()}`}>
      <div className="missao-topo">
        <strong>{missao.titulo}</strong>
        {missao.estado === 'CONCLUIDA' && <span className="selo-texto sucesso"><IconeFontAwesome nome="check" /> Concluída</span>}
        {missao.estado === 'EXPIRADA' && <span className="selo-texto bloqueio">Falhou</span>}
      </div>
      {!sim_nao && (
        <div className="barra">
          <div className="barra-trilho">
            <div className="barra-preenchida" style={{ width: `${porcentagem}%`, background: 'var(--destaque)' }} />
          </div>
          <span className="barra-valor">
            {missao.progresso}/{missao.alvo}
          </span>
        </div>
      )}
      <div className="missao-rodape">
        <span className="recompensa">
          +{missao.recompensaXp} XP · <IconeFontAwesome nome="money" /> {missao.recompensaMoedas}
        </span>
        {missao.estado === 'ATIVA' && (
          <span className="texto-suave">termina em {tempoRestante(missao.fim, agora)}</span>
        )}
      </div>
    </div>
  );
}

// ---------- Conquistas ----------
const ICONES: Record<string, NomeDoIcone> = {
  PRIMEIRO_FOCO: 'bullseye',
  STREAK_7: 'fire',
  DEZ_HORAS_DE_FOCO: 'hourglass',
  SEMANA_SEM_PAUSA_IGNORADA: 'leaf',
  PRIMEIRA_MISSAO: 'fileText',
  GUERREIRO: 'shield',
};

function Conquistas({ versao, mostrarErro }: PropsDeTela) {
  const conquistas = useDados(() => api.conquistas(), [versao], mostrarErro);
  const [escolhida, setEscolhida] = useState<Conquista | null>(null);
  if (conquistas === null) return <p className="texto-suave">Carregando…</p>;
  const obtidas = conquistas.filter((c) => c.obtida).length;
  return (
    <>
      <TituloDeSecao>
        {obtidas} de {conquistas.length} conquistas
      </TituloDeSecao>
      <div className="grade-conquistas">
        {conquistas.map((conquista) => (
          <button
            key={conquista.codigo}
            className={`conquista ${conquista.obtida ? 'obtida' : ''} ${escolhida?.codigo === conquista.codigo ? 'escolhida' : ''}`}
            onClick={() => setEscolhida(escolhida?.codigo === conquista.codigo ? null : conquista)}
          >
            <span className="conquista-icone"><IconeFontAwesome nome={ICONES[conquista.codigo] ?? 'trophy'} /></span>
            <span className="conquista-nome">{conquista.nome}</span>
          </button>
        ))}
      </div>
      {escolhida && (
        <div className="cartao detalhe-conquista">
          <strong>
            <IconeFontAwesome nome={ICONES[escolhida.codigo] ?? 'trophy'} /> {escolhida.nome}
          </strong>
          <p>{escolhida.descricao}</p>
          <span className="texto-suave">
            {escolhida.obtida && escolhida.obtidaEm
              ? `Obtida em ${new Date(escolhida.obtidaEm).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
              : 'Ainda não obtida'}
          </span>
        </div>
      )}
    </>
  );
}

// ---------- Loja e inventário ----------
const ESPACOS: Record<string, string> = { CABECA: 'Cabeça', ARMA: 'Arma', CAPA: 'Capa' };

function Loja({
  personagem,
  inventario,
  versao,
  recarregar,
  avisar,
  mostrarErro,
}: PropsDeTela & { personagem: Personagem; inventario: ItemDoInventario[] }) {
  const itens = useDados(() => api.itensDaLoja(), [versao], mostrarErro);
  const [ocupado, setOcupado] = useState(false);

  async function acao(fazer: () => Promise<unknown>, mensagem: string) {
    setOcupado(true);
    try {
      await fazer();
      avisar(mensagem, 'sucesso');
      recarregar();
    } catch (erro) {
      mostrarErro(erro);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <TituloDeSecao>Inventário</TituloDeSecao>
      {inventario.length === 0 && <p className="vazio">Nada por aqui ainda. Que tal comprar algo?</p>}
      {inventario.map((item) => (
        <div key={item.id} className="cartao item-inventario">
          <div className="item-icone">
            <IconeDoItem itemId={item.id} tamanho={40} />
          </div>
          <div className="item-texto">
            <strong>
              {item.nome}
              {item.tipo === 'POCAO' && ` × ${item.quantidade}`}
            </strong>
            <span className="texto-suave">{item.espaco ? ESPACOS[item.espaco] : item.descricao}</span>
          </div>
          {item.tipo === 'COSMETICO' ? (
            item.equipado ? (
              <button
                className="botao-secundario"
                disabled={ocupado}
                onClick={() => acao(() => api.desequipar(item.id), `${item.nome} desequipado`)}
              >
                Desequipar
              </button>
            ) : (
              <button
                className="botao-secundario destaque"
                disabled={ocupado}
                onClick={() => acao(() => api.equipar(item.id), `${item.nome} equipado`)}
              >
                Equipar
              </button>
            )
          ) : (
            <button
              className="botao-secundario destaque"
              disabled={ocupado || personagem.hp >= 100}
              title={personagem.hp >= 100 ? 'HP já está cheio' : undefined}
              onClick={() => acao(() => api.usarPocao(item.id), '+30 HP')}
            >
              {personagem.hp >= 100 ? 'HP cheio' : 'Usar'}
            </button>
          )}
        </div>
      ))}

      <TituloDeSecao acao={<span className="moedas"><IconeFontAwesome nome="money" /> {personagem.moedas}</span>}>Loja</TituloDeSecao>
      {itens === null && <p className="texto-suave">Carregando…</p>}
      <div className="grade-loja">
        {itens?.map((item) => (
          <CartaoDaLoja
            key={item.id}
            item={item}
            moedas={personagem.moedas}
            jaTem={item.tipo === 'COSMETICO' && inventario.some((posse) => posse.id === item.id)}
            ocupado={ocupado}
            aoComprar={() => acao(() => api.comprar(item.id), `Você comprou: ${item.nome}`)}
          />
        ))}
      </div>
    </>
  );
}

function CartaoDaLoja({
  item,
  moedas,
  jaTem,
  ocupado,
  aoComprar,
}: {
  item: Item;
  moedas: number;
  jaTem: boolean;
  ocupado: boolean;
  aoComprar: () => void;
}) {
  const faltam = item.preco - moedas;
  let motivo = '';
  if (jaTem) motivo = 'Você já tem';
  else if (faltam > 0) motivo = `Faltam ${faltam} moedas`;
  return (
    <div className="cartao item-loja">
      <div className="item-icone grande">
        <IconeDoItem itemId={item.id} tamanho={56} />
      </div>
      <strong>{item.nome}</strong>
      <span className="texto-suave">{item.espaco ? ESPACOS[item.espaco] : item.descricao}</span>
      <span className="preco"><IconeFontAwesome nome="money" /> {item.preco}</span>
      <button className="botao-secundario destaque" disabled={ocupado || motivo !== ''} onClick={aoComprar}>
        Comprar
      </button>
      {motivo && <span className="motivo">{motivo}</span>}
    </div>
  );
}

// Marcador das abas que chegam nos próximos prompts (F2 e F3).
export function EmBreve({ titulo, prompt }: { titulo: string; prompt: string }) {
  return (
    <div className="tela tela-em-breve">
      <h1>{titulo}</h1>
      <p className="texto-suave">Esta tela chega no {prompt}.</p>
    </div>
  );
}

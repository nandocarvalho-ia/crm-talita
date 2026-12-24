import { useMemo, useState } from 'react';
import { BadgeDollarSign, FileCheck2 } from 'lucide-react';
import { useLeadsAoVivo } from './Funil';
import type { Lead } from '../lib/tipos';
import { coluna, valorAConfirmar } from '../lib/tipos';
import { brl, dataCurta, hojeIso, relativo, tel } from '../lib/format';
import LeadPainel from '../components/LeadPainel';
import { Cabecalho, Erro, Gaveta } from '../components/ui';

function Linha({ l, vencido, onAbrir }: { l: Lead; vencido: boolean; onAbrir: () => void }) {
  return (
    <button onClick={onAbrir} className="cartao flex w-full flex-col gap-2 p-4 text-left transition hover:bg-white sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-sm font-bold">{l.nome || tel(l.telefone)}</span>
          {l.nome && <span className="shrink-0 text-xs text-apagado">{tel(l.telefone)}</span>}
        </div>
        {l.acompanhar_nota && <div className="mt-1 whitespace-pre-wrap text-sm">{l.acompanhar_nota}</div>}
        <div className="mt-1.5 flex flex-wrap gap-1">
          <span className="chip bg-papel text-noite-600">{coluna(l.status_crm)}</span>
          {l.valor_pago != null && <span className="chip bg-sol-100 text-sol-700"><BadgeDollarSign className="h-3 w-3" />{brl(l.valor_pago)}</span>}
          {valorAConfirmar(l) && <span className="chip bg-sol-100 text-sol-700">Valor a confirmar</span>}
          {l.contrato_recebido && <span className="chip bg-menta-100 text-menta-700"><FileCheck2 className="h-3 w-3" />Contrato</span>}
        </div>
      </div>
      <div className="shrink-0 text-xs text-apagado sm:text-right">
        {l.acompanhar_em && <div className={`text-sm font-bold ${vencido ? 'text-alerta' : 'text-tinta'}`}>{dataCurta(l.acompanhar_em)}</div>}
        {l.ultima_mensagem_em && <div>última mensagem: {relativo(l.ultima_mensagem_em)}</div>}
      </div>
    </button>
  );
}

/** Leads que a Dra. acompanha por mais tempo: marcação à parte da coluna do funil, com data e anotação. */
export default function Acompanhar() {
  const { data: leads = [], isLoading, error } = useLeadsAoVivo();
  const [aberto, setAberto] = useState<string | null>(null);
  const hoje = hojeIso();
  const grupos = useMemo(() => {
    const ac = leads.filter((l) => l.acompanhar);
    const porData = (a: Lead, b: Lead) => (a.acompanhar_em || '').localeCompare(b.acompanhar_em || '');
    return [
      { titulo: 'Para hoje ou atrasados', itens: ac.filter((l) => l.acompanhar_em && l.acompanhar_em <= hoje).sort(porData) },
      { titulo: 'Próximos', itens: ac.filter((l) => l.acompanhar_em && l.acompanhar_em > hoje).sort(porData) },
      { titulo: 'Sem data', itens: ac.filter((l) => !l.acompanhar_em) },
    ].filter((g) => g.itens.length);
  }, [leads, hoje]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Cabecalho titulo="Acompanhar" apoio="Leads que levam mais tempo para fechar. Na data marcada, eles entram na lista das 8h10 no WhatsApp." />
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4 md:px-0">
        {error && <Erro>Não consegui carregar os leads. Atualize a página; se continuar, confira a internet.</Erro>}
        {isLoading && <div className="text-sm text-apagado">Carregando…</div>}
        {!isLoading && !error && !grupos.length && (
          <div className="cartao p-6 text-sm text-apagado">Nenhum lead em acompanhamento. Abra um lead no Funil ou em Conversas e toque em <b>Acompanhar</b>.</div>)}
        {grupos.map((g) => (
          <section key={g.titulo} aria-label={g.titulo}>
            <h2 className="mb-2 text-sm font-bold">{g.titulo} <span className="numero text-apagado">{g.itens.length}</span></h2>
            <div className="space-y-2">{g.itens.map((l) => <Linha key={l.telefone} l={l} vencido={g.titulo.startsWith('Para hoje')} onAbrir={() => setAberto(l.telefone)} />)}</div>
          </section>))}
      </div>
      {aberto && <Gaveta onFechar={() => setAberto(null)}><LeadPainel telefone={aberto} onFechar={() => setAberto(null)} /></Gaveta>}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { FileText, Trash2, Upload } from 'lucide-react';
import EmptyState from './EmptyState';
import {
  enviarAtestado,
  excluirAtestado,
  listarAtestados,
} from '../services/atestados.js';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

function todayKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function errorText(cause) {
  if ([404, 405].includes(cause.response?.status)) {
    return 'Recurso ainda indisponível no servidor';
  }
  return cause.response?.data?.message || cause.message || 'Não foi possível carregar os atestados.';
}

export default function AtestadosPanel({
  perfil = 'aluno',
  mes,
  dataSelecionada,
  permitirEnvio = perfil === 'aluno' || perfil === 'professor',
  permitirExclusao = true,
  onAtestadosAtualizados,
}) {
  const [data, setData] = useState(dataSelecionada || todayKey());
  const mesConsulta = mes || data.slice(0, 7) || todayKey().slice(0, 7);
  const [arquivo, setArquivo] = useState(null);
  const [inputArquivoKey, setInputArquivoKey] = useState(0);
  const [atestados, setAtestados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [excluindoId, setExcluindoId] = useState(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    if (dataSelecionada) setData(dataSelecionada);
  }, [dataSelecionada]);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');
    setMensagem('');

    listarAtestados(mesConsulta)
      .then((lista) => {
        if (ativo) setAtestados(lista);
      })
      .catch((cause) => {
        if (!ativo) return;
        setAtestados([]);
        setErro(errorText(cause));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => { ativo = false; };
  }, [mesConsulta]);

  async function atualizarLista() {
    const lista = await listarAtestados(mesConsulta);
    setAtestados(lista);
    onAtestadosAtualizados?.(lista);
  }

  async function enviar(event) {
    event.preventDefault();
    setErro('');
    setMensagem('');

    if (!arquivo) {
      setErro('Selecione um arquivo PDF.');
      return;
    }
    if (!/\.pdf$/i.test(arquivo.name) || (arquivo.type && !['application/pdf', 'application/octet-stream'].includes(arquivo.type))) {
      setErro('Envie somente arquivos PDF.');
      return;
    }
    if (arquivo.size === 0 || arquivo.size > MAX_FILE_SIZE) {
      setErro(arquivo.size > MAX_FILE_SIZE ? 'O arquivo deve ter no máximo 50 MB.' : 'O arquivo PDF está vazio.');
      return;
    }

    try {
      if (await arquivo.slice(0, 5).text() !== '%PDF-') {
        setErro('O conteúdo do arquivo não é um PDF válido.');
        return;
      }
    } catch (cause) {
      setErro(cause.message || 'Não foi possível validar o arquivo PDF.');
      return;
    }

    setEnviando(true);
    try {
      await enviarAtestado({ arquivo, data });
    } catch (cause) {
      setErro(errorText(cause));
      setEnviando(false);
      return;
    }

    setArquivo(null);
    setInputArquivoKey((key) => key + 1);
    try {
      await atualizarLista();
      setMensagem('Atestado enviado com sucesso.');
    } catch (cause) {
      setErro(`Atestado enviado, mas não foi possível atualizar a lista: ${errorText(cause)}`);
    } finally {
      setEnviando(false);
    }
  }

  async function remover(atestado) {
    if (!window.confirm(`Excluir o arquivo ${atestado.nomeArquivo}?`)) return;
    setErro('');
    setMensagem('');
    setExcluindoId(atestado.id);
    try {
      await excluirAtestado(atestado.id);
      await atualizarLista();
      setMensagem('Atestado excluído com sucesso.');
    } catch (cause) {
      setErro(errorText(cause));
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <div className="space-y-4">
      {permitirEnvio && (
        <form onSubmit={enviar} className="space-y-3 rounded-xl2 border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand-action" />
            <h2 className="text-sm font-bold text-slate-800">Anexar atestado</h2>
          </div>
          <label className="block text-xs font-semibold text-slate-500">
            Data
            <input required type="date" readOnly={Boolean(dataSelecionada)} value={data} onChange={(event) => setData(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 read-only:bg-slate-50" />
          </label>
          <label className="block text-xs font-semibold text-slate-500">
            Arquivo (PDF; até 50 MB)
            <input key={inputArquivoKey} required type="file" accept=".pdf,application/pdf" onChange={(event) => setArquivo(event.target.files?.[0] ?? null)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-slate-700" />
          </label>
          <button disabled={enviando} className="inline-flex items-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Upload className="h-4 w-4" />{enviando ? 'Enviando...' : 'Enviar atestado'}
          </button>
        </form>
      )}

      <section className="rounded-xl2 border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-700">Atestados do mês</div>
        {carregando ? <p role="status" className="p-4 text-sm text-slate-500">Carregando atestados...</p> : atestados.length === 0 ? (
          erro
            ? <p role="alert" className="p-4 text-sm text-rose-700">{erro}</p>
            : <div className="p-3"><EmptyState message="Nenhum atestado cadastrado para este mês." /></div>
        ) : (
          <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
            {atestados.map((atestado) => (
              <li key={atestado.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <a href={atestado.urlArquivo} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-brand-action hover:underline">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="break-all">{atestado.nomeArquivo}</span>
                  </a>
                  <p className="mt-1 text-xs text-slate-500">{atestado.data || 'Data não informada'}</p>
                </div>
                {permitirExclusao && (
                  <button type="button" onClick={() => remover(atestado)} disabled={excluindoId === atestado.id} aria-label={`Excluir ${atestado.nomeArquivo}`} title="Excluir atestado" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-wait disabled:opacity-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {erro && atestados.length > 0 && <p role="alert" className="text-sm text-rose-700">{erro}</p>}
      {mensagem && <p role="status" className="text-sm text-emerald-700">{mensagem}</p>}
    </div>
  );
}

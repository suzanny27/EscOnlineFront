import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import AtestadosPanel from '../components/AtestadosPanel';
import {
  atualizarEventoLetivo,
  cadastrarEventoLetivo,
  excluirEventoLetivo,
  listarEventosLetivos,
} from '../services/calendario.js';
import { listarAtestados } from '../services/atestados.js';

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatSelectedDate(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(new Date(year, month - 1, day));
}

const EMPTY_FORM = { id: null, data: '', titulo: '', tipo: '', descricao: '' };

export default function Calendario({ role = 'aluno' }) {
  const today = new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [eventos, setEventos] = useState([]);
  const [atestados, setAtestados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAtestados, setLoadingAtestados] = useState(true);
  const [error, setError] = useState('');
  const [atestadoError, setAtestadoError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(EMPTY_FORM);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const isManagement = role === 'gestao';
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const mes = `${year}-${String(month + 1).padStart(2, '0')}`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    listarEventosLetivos(year)
      .then((items) => {
        if (active) setEventos(items);
      })
      .catch((cause) => {
        if (active) {
          setEventos([]);
          setError(cause.response?.data?.message || cause.message || 'Não foi possível carregar o calendário letivo.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [year, refresh]);

  useEffect(() => {
    let active = true;
    setLoadingAtestados(true);
    setAtestadoError('');

    listarAtestados(mes)
      .then((items) => {
        if (active) setAtestados(items);
      })
      .catch((cause) => {
        if (!active) return;
        setAtestados([]);
        setAtestadoError(cause.response?.data?.message || cause.message || 'Não foi possível carregar os atestados.');
      })
      .finally(() => {
        if (active) setLoadingAtestados(false);
      });

    return () => { active = false; };
  }, [mes]);

  const eventosDoMes = useMemo(
    () => eventos.filter((evento) => {
      const [eventYear, eventMonth] = String(evento.data ?? '').split('-').map(Number);
      return eventYear === year && eventMonth === month + 1;
    }),
    [eventos, month, year]
  );
  const eventosPorData = useMemo(
    () => eventosDoMes.reduce((groups, evento) => {
      if (!groups.has(evento.data)) groups.set(evento.data, []);
      groups.get(evento.data).push(evento);
      return groups;
    }, new Map()),
    [eventosDoMes]
  );
  const atestadosPorData = useMemo(
    () => atestados.reduce((groups, atestado) => {
      if (!groups.has(atestado.data)) groups.set(atestado.data, []);
      groups.get(atestado.data).push(atestado);
      return groups;
    }, new Map()),
    [atestados]
  );

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = [
    ...Array.from({ length: firstWeekday }, (_, index) => ({ key: `empty-${index}`, day: null })),
    ...Array.from({ length: daysInMonth }, (_, index) => ({ key: `day-${index + 1}`, day: index + 1 })),
  ];

  function navigateMonth(offset) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function openDay(day) {
    const date = formatDateKey(new Date(year, month, day));
    setSelectedDate(date);
    setEditingEvent({ ...EMPTY_FORM, data: date });
    setFormOpen(false);
    setActionError('');
    setModalOpen(true);
  }

  function openNewEvent() {
    const date = selectedDate || formatDateKey(new Date(year, month, 1));
    setSelectedDate(date);
    setEditingEvent({ ...EMPTY_FORM, data: date });
    setFormOpen(true);
    setActionError('');
    setModalOpen(true);
  }

  function openEditEvent(evento) {
    setEditingEvent({
      id: evento.id,
      data: evento.data,
      titulo: evento.titulo ?? '',
      tipo: evento.tipo ?? '',
      descricao: evento.descricao ?? '',
    });
    setFormOpen(true);
    setActionError('');
  }

  async function saveEvent(event) {
    event.preventDefault();
    setSaving(true);
    setActionError('');
    const payload = {
      data: editingEvent.data,
      titulo: editingEvent.titulo.trim(),
      tipo: editingEvent.tipo.trim(),
      descricao: editingEvent.descricao.trim(),
    };

    try {
      if (editingEvent.id == null) await cadastrarEventoLetivo(payload);
      else await atualizarEventoLetivo(editingEvent.id, payload);
      setSelectedDate(payload.data);
      setEditingEvent({ ...EMPTY_FORM, data: payload.data });
      setFormOpen(false);
      setRefresh((value) => value + 1);
    } catch (cause) {
      setActionError(cause.response?.data?.message || cause.message || 'Não foi possível salvar o evento.');
    } finally {
      setSaving(false);
    }
  }

  async function removeEvent(evento) {
    if (!window.confirm(`Excluir o evento "${evento.titulo}"?`)) return;
    setDeletingId(evento.id);
    setActionError('');
    try {
      await excluirEventoLetivo(evento.id);
      setRefresh((value) => value + 1);
    } catch (cause) {
      setActionError(cause.response?.data?.message || cause.message || 'Não foi possível excluir o evento.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <Breadcrumb items={['Início', 'Calendário']} />

      <div className="bg-white rounded-xl2 shadow-card p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold capitalize text-slate-700">{MONTHS[month]} {year}</h2>
            <p className="mt-1 text-sm text-slate-500">Eventos do calendário letivo</p>
          </div>
          <div className="flex items-center gap-2">
            {isManagement && (
              <button
                type="button"
                onClick={openNewEvent}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white"
                style={{ backgroundColor: 'rgb(var(--accent-700))' }}
              >
                <Plus size={16} /> Novo evento
              </button>
            )}
            <button type="button" onClick={() => navigateMonth(-1)} aria-label="Mês anterior" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => navigateMonth(1)} aria-label="Próximo mês" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {loading && <p role="status" className="mb-4 text-sm text-slate-500">Carregando calendário letivo...</p>}
        {error && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {loadingAtestados && <p role="status" className="mb-2 text-sm text-slate-500">Carregando marcadores de atestados...</p>}
        {atestadoError && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{atestadoError}</p>}

        <div className="grid grid-cols-7 border-b border-slate-100 pb-2 text-center text-xs font-semibold text-slate-400">
          {WEEKDAYS.map((day) => <div key={day} className="py-2">{day}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {calendarCells.map(({ key, day }) => {
            if (day == null) return <div key={key} className="min-h-20 border-b border-r border-slate-100 sm:min-h-24" />;
            const dateKey = formatDateKey(new Date(year, month, day));
            const dayEvents = eventosPorData.get(dateKey) ?? [];
            const dayAtestados = atestadosPorData.get(dateKey) ?? [];
            const isToday = dateKey === formatDateKey(today);
            return (
              <button
                key={key}
                type="button"
                onClick={() => openDay(day)}
                aria-label={`${formatSelectedDate(dateKey)}${dayEvents.length ? `, ${dayEvents.length} evento(s)` : ''}${dayAtestados.length ? `, ${dayAtestados.length} atestado(s)` : ''}`}
                className="min-h-20 border-b border-r border-slate-100 p-1.5 text-left transition-colors hover:bg-slate-50 sm:min-h-24 sm:p-2"
                style={isToday ? { backgroundColor: 'rgb(var(--accent-50))' } : undefined}
              >
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm ${isToday ? 'font-bold text-white' : 'text-slate-700'}`}
                  style={isToday ? { backgroundColor: 'rgb(var(--accent-700))' } : undefined}
                >
                  {day}
                </span>
                <span className="mt-1 block space-y-1">
                  {dayEvents.slice(0, 2).map((evento) => (
                    <span key={evento.id} className="block truncate rounded px-1 py-0.5 text-[10px] font-medium text-slate-700 sm:text-xs" style={{ backgroundColor: 'rgb(var(--accent-50))' }}>
                      {evento.titulo}
                    </span>
                  ))}
                  {dayEvents.length > 2 && <span className="block text-[10px] text-slate-500">+{dayEvents.length - 2} eventos</span>}
                  {dayAtestados.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'rgb(var(--accent-700))' }} />
                      {dayAtestados.length} atestado{dayAtestados.length > 1 ? 's' : ''}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="max-h-[85vh] overflow-y-auto p-5">
          <h2 className="text-base font-bold capitalize text-slate-800">{formatSelectedDate(selectedDate)}</h2>
          {isManagement && formOpen ? (
            <form onSubmit={saveEvent} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-600">
                Data
                <input required type="date" value={editingEvent.data} onChange={(event) => setEditingEvent((current) => ({ ...current, data: event.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Título
                <input required value={editingEvent.titulo} onChange={(event) => setEditingEvent((current) => ({ ...current, titulo: event.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Tipo
                <input required value={editingEvent.tipo} onChange={(event) => setEditingEvent((current) => ({ ...current, tipo: event.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Descrição
                <textarea value={editingEvent.descricao} onChange={(event) => setEditingEvent((current) => ({ ...current, descricao: event.target.value }))} rows={3} className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
              </label>
              {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => { setEditingEvent({ ...EMPTY_FORM, data: selectedDate }); setFormOpen(false); setActionError(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600">Cancelar edição</button>
                <button disabled={saving} className="rounded-lg px-3 py-2 text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: 'rgb(var(--accent-700))' }}>
                  {saving ? 'Salvando...' : editingEvent.id == null ? 'Salvar evento' : 'Atualizar evento'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {(eventosPorData.get(selectedDate) ?? []).length === 0 ? (
                <EmptyState message="Nenhum evento nesta data." />
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {(eventosPorData.get(selectedDate) ?? []).map((evento) => (
                    <li key={evento.id} className="py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{evento.titulo}</p>
                          {evento.tipo && <p className="mt-0.5 text-xs font-medium text-slate-500">{evento.tipo}</p>}
                        </div>
                        {isManagement && (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => openEditEvent(evento)} aria-label={`Editar ${evento.titulo}`} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Pencil size={15} /></button>
                            <button type="button" onClick={() => removeEvent(evento)} disabled={deletingId === evento.id} aria-label={`Excluir ${evento.titulo}`} className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                          </div>
                        )}
                      </div>
                      {evento.descricao && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{evento.descricao}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {actionError && <p role="alert" className="mt-3 text-sm text-rose-700">{actionError}</p>}
              {isManagement && (
                <button type="button" onClick={openNewEvent} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white" style={{ backgroundColor: 'rgb(var(--accent-700))' }}>
                  <Plus size={16} /> Novo evento nesta data
                </button>
              )}
            </>
          )}
          <div className="mt-4 border-t border-slate-100 pt-4">
            <AtestadosPanel
              perfil={role}
              mes={mes}
              dataSelecionada={selectedDate}
              permitirEnvio={role === 'aluno' || role === 'professor'}
              onAtestadosAtualizados={(items) => {
                setAtestados(items);
                setAtestadoError('');
              }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

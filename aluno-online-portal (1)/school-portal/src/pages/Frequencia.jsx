import React, { useState } from 'react';
import Breadcrumb from '../components/Breadcrumb';
import AtestadosPanel from '../components/AtestadosPanel';
import FrequenciaAluno from '../components/FrequenciaAluno';

export default function Frequencia({ matricula }) {
  const [activeTab, setActiveTab] = useState('frequencia');

  return (
    <div>
      <Breadcrumb items={['Início', 'Frequência']} />

      <div className="mb-4 inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Seção de frequência">
        <button type="button" onClick={() => setActiveTab('frequencia')} aria-pressed={activeTab === 'frequencia'} className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === 'frequencia' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Frequência</button>
        <button type="button" onClick={() => setActiveTab('atestados')} aria-pressed={activeTab === 'atestados'} className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === 'atestados' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Atestados</button>
      </div>

      {activeTab === 'atestados'
        ? <AtestadosPanel perfil="aluno" permitirEnvio dataSelecionada={undefined} />
        : <FrequenciaAluno matricula={matricula} />}
    </div>
  );
}

import React from 'react';
import AtestadosPanel from '../components/AtestadosPanel';

export default function Atestados({ role }) {
  return <AtestadosPanel perfil={role} permitirEnvio={role === 'aluno' || role === 'professor'} />;
}

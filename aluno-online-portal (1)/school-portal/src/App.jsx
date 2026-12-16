import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Modal from './components/Modal';
import Button from './components/Button';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import StudentInfo from './pages/StudentInfo';
import DadosPessoais from './pages/DadosPessoais';
import MinhaTurma from './pages/MinhaTurma';
import Horario from './pages/Horario';
import Calendario from './pages/Calendario';
import Boletim from './pages/Boletim';
import Atividades from './pages/Atividades';
import Frequencia from './pages/Frequencia';
import MaterialDidatico from './pages/MaterialDidatico';
import Avaliacoes from './pages/Avaliacoes';
import Atestados from './pages/Atestados';
import FichaBiografica from './pages/FichaBiografica';
import Partners from './pages/Partners';
import Noticias from './pages/Noticias';
import Feedback from './pages/Feedback';
import Privacidade from './pages/Privacidade';
import ProfessorTurmas from './pages/professor/Turmas';
import ProfessorDiario from './pages/professor/Diario';
import ProfessorNotas from './pages/professor/Notas';
import ProfessorHorario from './pages/professor/Horarios';
import ProfessorParceiros from './pages/professor/Parceiros';
import ProfessorCriticas from './pages/professor/Criticas';
import GestaoHome from './pages/gestao/Home';
import GestaoCadastros from './pages/gestao/Cadastros';
import GestaoTurmas from './pages/gestao/Turmas';
import ResponsavelInicio from './pages/responsavel/Inicio';
import ResponsavelBoletim from './pages/responsavel/Boletim';
import ResponsavelFrequencia from './pages/responsavel/Frequencia';
import ResponsavelComunicados from './pages/responsavel/Comunicados';
import { CadastrosProvider } from './context/CadastrosContext';
import { getMatricula, getSession, logout } from './services/authService';
import { Users, UserRound, Star, Clock, Handshake, MessageSquareWarning, Home as HomeIcon, GraduationCap, NotebookPen, ClipboardCheck, FileText, Megaphone, CalendarDays } from 'lucide-react';

const pages = {
  inicio: { title: 'ESC Online', component: Dashboard },
  'dados-pessoais': { title: 'Dados Pessoais', component: StudentInfo },
  'minha-turma': { title: 'Minha Turma', component: MinhaTurma },
  horario: { title: 'Horários', component: Horario },
  calendario: { title: 'Calendário Letivo', component: Calendario },
  boletim: { title: 'Boletim', component: Boletim },
  atestados: { title: 'Atestados', component: Atestados },
  atividades: { title: 'Atividades', component: Atividades },
  frequencia: { title: 'Frequência', component: Frequencia },
  material: { title: 'Material Didático', component: MaterialDidatico },
  avaliacoes: { title: 'Avaliações Online', component: Avaliacoes },
  ficha: { title: 'Ficha Biográfica', component: FichaBiografica },
  parceiros: { title: 'Parceiros', component: Partners },
  noticias: { title: 'Notícias', component: Noticias },
  feedback: { title: 'Críticas ou Sugestões', component: Feedback },
  privacidade: { title: 'Políticas de Privacidade', component: Privacidade },
};

const professorMenuItems = [
  { key: 'dados-pessoais', label: 'Dados pessoais', icon: UserRound },
  { key: 'diario', label: 'Diário', icon: NotebookPen },
  { key: 'turmas', label: 'Minhas Turmas', icon: Users },
  { key: 'notas', label: 'Lançar Notas', icon: Star },
  { key: 'atestados', label: 'Atestados', icon: FileText },
  { key: 'horario', label: 'Meu Horário', icon: Clock },
  { key: 'calendario', label: 'Calendário Letivo', icon: CalendarDays },
  { key: 'parceiros', label: 'Parceiros', icon: Handshake },
  { key: 'criticas', label: 'Críticas ou Sugestões', icon: MessageSquareWarning },
];

const professorPages = {
  'dados-pessoais': { title: 'Dados pessoais', component: DadosPessoais },
  diario: { title: 'Diário', component: ProfessorDiario },
  turmas: { title: 'Minhas Turmas', component: ProfessorTurmas },
  notas: { title: 'Lançar Notas', component: ProfessorNotas },
  atestados: { title: 'Atestados', component: Atestados },
  horario: { title: 'Meu Horário', component: ProfessorHorario },
  calendario: { title: 'Calendário Letivo', component: Calendario },
  parceiros: { title: 'Parceiros', component: ProfessorParceiros },
  criticas: { title: 'Críticas ou Sugestões', component: ProfessorCriticas },
};

const gestaoMenuItems = [
  { key: 'home', label: 'Início', icon: HomeIcon },
  { key: 'dados-pessoais', label: 'Dados pessoais', icon: UserRound },
  { key: 'cadastros', label: 'Cadastros', icon: Users },
  { key: 'turmas', label: 'Turmas', icon: GraduationCap },
  { key: 'calendario', label: 'Calendário Letivo', icon: CalendarDays },
];

const gestaoPages = {
  home: { title: 'Início', component: GestaoHome },
  'dados-pessoais': { title: 'Dados pessoais', component: DadosPessoais },
  cadastros: { title: 'Cadastros', component: GestaoCadastros },
  turmas: { title: 'Turmas', component: GestaoTurmas },
  calendario: { title: 'Calendário Letivo', component: Calendario },
};

const responsavelMenuItems = [
  { key: 'inicio', label: 'Início', icon: HomeIcon },
  { key: 'dados-pessoais', label: 'Dados pessoais', icon: UserRound },
  { key: 'boletim', label: 'Boletim', icon: Star },
  { key: 'calendario', label: 'Calendário Letivo', icon: CalendarDays },
  { key: 'frequencia', label: 'Frequência', icon: ClipboardCheck },
  { key: 'comunicados', label: 'Comunicados', icon: Megaphone },
];

const responsavelPages = {
  inicio: { title: 'Início', component: ResponsavelInicio },
  'dados-pessoais': { title: 'Dados pessoais', component: DadosPessoais },
  boletim: { title: 'Boletim', component: ResponsavelBoletim },
  calendario: { title: 'Calendário Letivo', component: Calendario },
  frequencia: { title: 'Frequência', component: ResponsavelFrequencia },
  comunicados: { title: 'Comunicados', component: ResponsavelComunicados },
};

const startPageByRole = {
  aluno: 'inicio',
  professor: 'diario',
  gestao: 'home',
  responsavel: 'inicio',
};

const roleLabels = {
  aluno: 'Aluno',
  professor: 'Professor',
  gestao: 'Gestão',
  responsavel: 'Responsável',
};

function readInitialAuthState() {
  try {
    return { user: getSession(), error: '' };
  } catch (error) {
    return {
      user: null,
      error: error.message || 'Não foi possível restaurar a sessão. Faça login novamente.',
    };
  }
}

function getInitials(name) {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'U';
}

export default function App() {
  const [authState, setAuthState] = useState(readInitialAuthState);
  const [activePage, setActivePage] = useState(() => startPageByRole[authState.user?.role] ?? 'inicio');
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isLogoutModalOpen, setLogoutModalOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const user = authState.user;
  const role = user?.role ?? null;
  const isProfessor = role === 'professor';
  const isGestao = role === 'gestao';
  const isResponsavel = role === 'responsavel';

  const currentPages = isProfessor ? professorPages : isGestao ? gestaoPages : isResponsavel ? responsavelPages : pages;
  const currentMenuItems = isProfessor ? professorMenuItems : isGestao ? gestaoMenuItems : isResponsavel ? responsavelMenuItems : undefined;
  const userName = String(user?.nome ?? '').trim() || roleLabels[role] || 'Usuário';
  const currentProfile = {
    name: userName,
    subtitle: roleLabels[role] || '',
    initials: getInitials(userName),
  };

  useEffect(() => {
    function handleSessionExpired() {
      setAuthState({ user: null, error: 'Sua sessão expirou. Faça login novamente.' });
      setActivePage('inicio');
      setIsLogoutModalOpen(false);
    }

    window.addEventListener('auth:expired', handleSessionExpired);
    return () => window.removeEventListener('auth:expired', handleSessionExpired);
  }, []);

  function handleNavigate(page) {
    setActivePage(currentPages[page] ? page : Object.keys(currentPages)[0]);
    setSidebarOpen(false);
  }

  function confirmLogout() {
    try {
      logout();
      setAuthState({ user: null, error: '' });
      setLogoutError('');
      setIsLogoutModalOpen(false);
      setActivePage('inicio');
    } catch (error) {
      setLogoutError(error.message || 'Não foi possível encerrar a sessão.');
    }
  }

  function handleLogin(loggedInUser) {
    setAuthState({ user: loggedInUser, error: '' });
    setActivePage(startPageByRole[loggedInUser.role]);
  }

  if (!user) {
    return <Login onLogin={handleLogin} initialError={authState.error} />;
  }

  const PageComponent = currentPages[activePage]?.component ?? Object.values(currentPages)[0].component;
  const pageTitle = currentPages[activePage]?.title ?? Object.values(currentPages)[0].title;

  const accentByRole = {
    aluno: { 900: '1 1 32', 700: '252 76 2', 500: '239 44 193', 400: '189 187 255', 50: '200 246 249' },
    professor: { 900: '1 1 32', 700: '252 76 2', 500: '239 44 193', 400: '189 187 255', 50: '200 246 249' },
    gestao: { 900: '1 1 32', 700: '252 76 2', 500: '239 44 193', 400: '189 187 255', 50: '200 246 249' },
    responsavel: { 900: '1 1 32', 700: '252 76 2', 500: '239 44 193', 400: '189 187 255', 50: '200 246 249' },
  };
  const accent = accentByRole[role];
  const accentStyle = accent ? {
    '--accent-900': accent[900],
    '--accent-700': accent[700],
    '--accent-500': accent[500],
    '--accent-400': accent[400],
    '--accent-50': accent[50],
  } : undefined;

  let matricula = String(user.perfilId ?? '');
  let identityError = '';
  if (role === 'aluno' || role === 'responsavel') {
    try {
      matricula = getMatricula();
    } catch (error) {
      identityError = error.message || 'Não foi possível identificar a matrícula.';
    }
  }

  const content = (
    <div className="min-h-screen flex bg-slate-50" style={accentStyle}>
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        isOpen={isSidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => setLogoutModalOpen(true)}
        items={currentMenuItems}
        profile={currentProfile}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title={pageTitle}
          onMenuClick={() => setSidebarOpen(true)}
        />

        <main className="flex-1 p-4 md:p-8">
          {identityError
            ? <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{identityError}</p>
            : <PageComponent matricula={matricula} role={role} user={user} onNavigate={handleNavigate} />}
        </main>
      </div>

      <Modal open={isLogoutModalOpen} onClose={() => setLogoutModalOpen(false)}>
        <div className="p-6 text-center">
          <h3 className="text-lg font-bold text-brand-900 mb-2">Saindo</h3>
          <p className="text-sm text-slate-500 mb-6">Você realmente deseja sair?</p>
          {logoutError && <p role="alert" className="mb-4 text-sm text-rose-700">{logoutError}</p>}
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setLogoutModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" className="flex-1" onClick={confirmLogout}>
              Sair
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );

  return isGestao ? <CadastrosProvider>{content}</CadastrosProvider> : content;
}

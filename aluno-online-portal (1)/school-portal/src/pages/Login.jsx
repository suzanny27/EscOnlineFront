import React, { useEffect, useRef, useState } from 'react';
import { BriefcaseBusiness, GraduationCap, UserRound, UsersRound } from 'lucide-react';
import { login } from '../services/authService';

const loginRoles = [
  { role: 'aluno', label: 'Aluno', detail: 'Área do estudante', icon: GraduationCap, color: '#4f46e5' },
  { role: 'professor', label: 'Professor', detail: 'Área do professor', icon: UserRound, color: '#0284c7' },
  { role: 'responsavel', label: 'Responsável', detail: 'Acompanhamento escolar', icon: UsersRound, color: '#059669' },
  { role: 'gestao', label: 'Gestão escolar', detail: 'Administração da escola', icon: BriefcaseBusiness, color: '#7c3aed' },
];

export default function Login({ onLogin, initialError = '' }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [comoResponsavel, setComoResponsavel] = useState(false);
  const [error, setError] = useState(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const selectedRoleDetails = loginRoles.find(({ role }) => role === selectedRole);
  const responsibleRoleDetails = loginRoles.find(({ role }) => role === 'responsavel');
  const activeRoleDetails = comoResponsavel ? responsibleRoleDetails : selectedRoleDetails;

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!comoResponsavel && !selectedRole) {
      setError('Selecione seu perfil para continuar.');
      return;
    }
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);

    try {
      const user = await login({
        email,
        senha,
        comoResponsavel,
      });
      onLogin(user);
    } catch (loginError) {
      const status = loginError.response?.status;
      const message = (status === 401
        ? 'E-mail ou senha inválidos.'
        : status === 403
          ? comoResponsavel
            ? 'Este aluno ainda não tem responsável vinculado'
            : 'Sem permissão para acessar este recurso'
          : [404, 405].includes(status)
            ? 'Recurso ainda indisponível no servidor'
            : loginError.message)
        || 'Não foi possível entrar.';
      setError(message);
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundColor: '#010120',
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2 mb-6 px-1">
          <GraduationCap size={22} className="text-accent-mint" />
          <span className="font-bold text-white">ESC Online</span>
        </div>

        <div className="bg-white rounded-xl2 border border-white/10 shadow-card-hover p-7 sm:p-8">

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-slate-800 mb-1">Entrar no portal</h1>
              <p className="text-sm text-slate-400">Escolha seu perfil e entre com seu e-mail e senha.</p>
            </div>

            <fieldset>
              <legend className="mb-2 block text-xs font-semibold text-slate-500">Acessar como</legend>
              <div className="grid grid-cols-2 gap-2">
                {loginRoles.map(({ role, label, detail, icon: Icon, color }) => {
                  const selected = comoResponsavel ? role === 'responsavel' : selectedRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedRole(role);
                        setComoResponsavel(role === 'responsavel');
                        setError('');
                      }}
                      disabled={isSubmitting}
                      className="flex min-h-[76px] items-center gap-2 rounded-lg border-2 px-3 py-2 text-left transition-colors disabled:cursor-wait disabled:opacity-60"
                      style={{
                        borderColor: selected ? color : '#e2e8f0',
                        backgroundColor: selected ? `${color}0d` : '#ffffff',
                        color: selected ? color : '#475569',
                      }}
                    >
                      <Icon size={20} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block text-xs font-bold">{label}</span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-slate-500">{detail}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <input
                type="checkbox"
                checked={comoResponsavel}
                onChange={(event) => {
                  setComoResponsavel(event.target.checked);
                  if (event.target.checked) setSelectedRole('responsavel');
                  else if (selectedRole === 'responsavel') setSelectedRole('');
                  setError('');
                }}
                disabled={isSubmitting}
                className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-700"
              />
              Sou responsável
            </label>
            {comoResponsavel && (
              <p className="-mt-2 text-xs text-slate-500">Use seu e-mail e a senha cadastrados pela Gestão Escolar</p>
            )}

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            {activeRoleDetails && (
              <section aria-labelledby="selected-role-title" className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <h2 id="selected-role-title" className="text-sm font-bold text-slate-800">
                    Entrar como {activeRoleDetails.label}
                  </h2>
                  {!comoResponsavel && <p className="mt-1 text-xs text-slate-500">Informe as credenciais cadastradas para este perfil.</p>}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500" htmlFor="email">
                    E-mail
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700"
                    placeholder="seu@email.com"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500" htmlFor="password">
                    Senha
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={senha}
                    onChange={(event) => setSenha(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700"
                    placeholder="Digite sua senha"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-brand-900 py-2.5 font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {isSubmitting ? 'Conectando...' : `Entrar como ${activeRoleDetails.label}`}
                </button>
              </section>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

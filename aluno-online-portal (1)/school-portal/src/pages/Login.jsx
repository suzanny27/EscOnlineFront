import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { login } from '../services/authService';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const user = await login({ email, senha });
      onLogin(user);
    } catch (loginError) {
      const status = loginError.response?.status;
      const message = loginError.response?.data?.message
        || (status === 401
          ? 'E-mail ou senha inválidos.'
          : status === 403
            ? 'Seu perfil não tem permissão para acessar o sistema.'
            : loginError.message)
        || 'Não foi possível entrar.';
      setError(message);
    } finally {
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
              <p className="text-sm text-slate-400">Use seu e-mail e senha cadastrados.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1" htmlFor="email">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1" htmlFor="password">
                Senha
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700"
                placeholder="Digite sua senha"
              />
            </div>

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-brand-900 py-2.5 font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

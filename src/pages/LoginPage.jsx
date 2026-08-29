import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { HeartPulse, LogIn, Mail, Phone, Lock, AlertCircle } from 'lucide-react';
import Button from '../components/common/Button';
import Card, { CardBody, CardHeader } from '../components/common/Card';
import LanguageSelector from '../components/common/LanguageSelector';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const { login, isAuthenticated } = useAuth();

  const [loginMethod, setLoginMethod] = useState('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  if (isAuthenticated) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await login({
        email: loginMethod === 'email' ? email : '',
        phone: loginMethod === 'phone' ? phone : '',
        password,
      });
      navigate(from, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.non_field_errors?.[0] ||
        t('auth.invalidCredentials');
      setError(typeof message === 'string' ? message : t('auth.invalidCredentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50/70 via-slate-50 to-white flex flex-col">
      <header className="px-4 sm:px-8 py-4 flex items-center justify-between border-b border-brand-100 bg-white/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-600 flex items-center justify-center text-white shadow-touch">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 text-lg leading-tight">{t('brand.name')}</h1>
            <p className="text-xs text-brand-700 font-semibold hidden sm:block">{t('brand.tagline')}</p>
          </div>
        </div>
        <LanguageSelector variant="header" />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader
            title={t('auth.loginTitle')}
            subtitle={t('auth.loginSubtitle')}
          />
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setLoginMethod('email')}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    loginMethod === 'email' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t('auth.useEmail')}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMethod('phone')}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    loginMethod === 'phone' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t('auth.usePhone')}
                </button>
              </div>

              {loginMethod === 'email' ? (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t('auth.email')}</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                      placeholder={t('auth.emailPlaceholder')}
                      required
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t('auth.phone')}</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                      placeholder={t('auth.phonePlaceholder')}
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t('auth.password')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                    placeholder={t('auth.passwordPlaceholder')}
                    required
                    minLength={6}
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                icon={LogIn}
                isLoading={isSubmitting}
                loadingText={t('auth.loggingIn')}
              >
                {t('auth.loginButton')}
              </Button>
            </form>

            <p className="text-center text-sm text-slate-600 mt-6">
              {t('auth.noAccount')}{' '}
              <Link to="/register" className="font-semibold text-brand-700 hover:text-brand-800">
                {t('auth.registerLink')}
              </Link>
            </p>
          </CardBody>
        </Card>
      </main>
    </div>
  );
};

export default LoginPage;

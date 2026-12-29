import { useTranslation } from 'react-i18next';
import SelectField from './form/SelectField';

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith('ur') ? 'ur' : 'en';

  return (
    <label className={`inline-flex items-center gap-2 text-sm text-slate-600 shrink-0 ${className}`}>
      <span className="sr-only">{t('language.label')}</span>
      <SelectField
        ariaLabel={t('language.label')}
        value={language}
        onChange={(value) => void i18n.changeLanguage(value)}
        nowrap
        className="!w-auto min-w-[92px] sm:min-w-[116px] !px-2.5 sm:!px-3 !py-1.5 sm:!py-2 text-xs sm:text-sm whitespace-nowrap"
        options={[
          { value: 'en', label: 'English' },
          { value: 'ur', label: 'اردو' },
        ]}
      />
    </label>
  );
}

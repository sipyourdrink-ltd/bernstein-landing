import { TranslatedPrivacy, privacyMetadata } from '@/app/privacy/PrivacyDocument';

export const metadata = privacyMetadata('ru');

export default function PrivacyPage() {
  return <TranslatedPrivacy locale="ru" />;
}

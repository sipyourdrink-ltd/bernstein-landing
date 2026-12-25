import { TranslatedPrivacy, privacyMetadata } from '@/app/privacy/PrivacyDocument';

export const metadata = privacyMetadata('hi');

export default function PrivacyPage() {
  return <TranslatedPrivacy locale="hi" />;
}

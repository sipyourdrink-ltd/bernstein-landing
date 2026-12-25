import { TranslatedPrivacy, privacyMetadata } from '@/app/privacy/PrivacyDocument';

export const metadata = privacyMetadata('zh-Hans');

export default function PrivacyPage() {
  return <TranslatedPrivacy locale="zh-Hans" />;
}

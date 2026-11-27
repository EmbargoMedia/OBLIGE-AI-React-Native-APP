import { useCallback, useState } from 'react';
import { consentItems, emptyConsentChoices, hasRequiredConsents, type ConsentChoices, type ConsentKey } from '@/core/privacy/constants/consents';
export function useConsentForm(initial: ConsentChoices = emptyConsentChoices) {
  const [choices, setChoices] = useState<ConsentChoices>({ ...initial });
  const [detail, setDetail] = useState<ConsentKey | null>(null);
  const toggle = useCallback((key: ConsentKey) => setChoices(value => ({ ...value, [key]: !value[key] })), []);
  const all = consentItems.every(item => choices[item.key]);
  const toggleAll = useCallback(() => setChoices({ privacy_collection: !all, third_party_provision: !all, marketing_collection: !all, advertising_email: !all }), [all]);
  const closeDetail = useCallback(() => setDetail(null), []);
  return { choices, toggle, all, toggleAll, detail, openDetail: setDetail, closeDetail, valid: hasRequiredConsents(choices) };
}

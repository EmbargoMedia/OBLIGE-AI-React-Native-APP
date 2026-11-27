import { useCallback, useRef, useState } from 'react';
import { useAlert } from '@/shared/hooks/useAlert';
import type { CommunicationChannelId } from '@/features/communication/constants/communication';
import {
  openKakaoCustomerChannel,
  openNaverBrandHub,
  openWeChatPatientCommunication,
  openWhatsAppConsultation,
  type CommunicationActionResult,
} from '@/features/communication/services/communicationService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';

const channelTitles: Record<CommunicationChannelId, string> = {
  kakao_channel: '카카오톡 공식 채널',
  naver_brand_hub: '네이버 브랜드 허브',
  whatsapp_consult: 'WhatsApp 글로벌 상담',
  wechat_patient: 'WeChat 국제 환자 지원',
};

export function useCommunicationChannels(inquiryContext?: string) {
  const { showAlert } = useAlert();
  const [busy, setBusy] = useState(false);
  const [activeChannel, setActiveChannel] = useState<CommunicationChannelId | null>(null);
  const lock = useRef(false);

  const openChannel = useCallback(
    async (channelId: CommunicationChannelId) => {
      if (lock.current) return;
      lock.current = true;
      setBusy(true);
      setActiveChannel(channelId);
      const inquiry = inquiryContext?.trim() || undefined;

      try {
        let result: CommunicationActionResult;
        if (channelId === 'kakao_channel') {
          result = await openKakaoCustomerChannel({ chat: true });
        } else if (channelId === 'naver_brand_hub') {
          result = await openNaverBrandHub();
        } else if (channelId === 'whatsapp_consult') {
          result = await openWhatsAppConsultation(inquiry);
        } else {
          result = await openWeChatPatientCommunication(inquiry);
        }

        if (!result.ok || result.status === 'copied_fallback' || result.status === 'app_not_installed') {
          showAlert({ title: channelTitles[channelId], message: result.message });
        }
      } catch (reason) {
        showAlert({ title: channelTitles[channelId], message: getErrorMessage(reason) });
      } finally {
        lock.current = false;
        setBusy(false);
        setActiveChannel(null);
      }
    },
    [inquiryContext, showAlert],
  );

  return { busy, activeChannel, openChannel };
}

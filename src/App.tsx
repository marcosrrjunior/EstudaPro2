import { useEffect } from 'react';
import { EstudaPro } from '@/components/estudapro/app';
import { attachStylusBridge } from '@/src/services/android-bridge';

const LOCAL_OFFLINE_USER = {
  userId: 'local-offline-device',
  displayName: 'Dispositivo Local (Offline)',
  email: 'offline@estudapro.local',
};

export default function App() {
  useEffect(() => {
    return attachStylusBridge();
  }, []);

  return <EstudaPro user={LOCAL_OFFLINE_USER} />;
}

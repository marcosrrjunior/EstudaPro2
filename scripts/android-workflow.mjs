import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const command=process.argv[2];
if(!['sync','open','build'].includes(command))throw new Error('Use sync, open ou build.');
const doctor=spawnSync(process.execPath,['scripts/android-doctor.mjs','--require-ready'],{cwd:root,stdio:'inherit'});
if(doctor.status!==0)process.exit(doctor.status??1);
const result=spawnSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',command==='build'?'sync':command,'android'],{cwd:root,stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
if(command==='build'){
  const windows=process.platform==='win32';
  const built=spawnSync(windows?'cmd.exe':'./gradlew',windows?['/c','gradlew.bat','assembleDebug']:['assembleDebug'],{cwd:resolve(root,'android'),stdio:'inherit'});
  if(built.status===0)console.log('Compilação concluída. APK: android/app/build/outputs/apk/debug/app-debug.apk. Teste de instalação ainda necessário.');
  process.exit(built.status??1);
}
process.exit(0);

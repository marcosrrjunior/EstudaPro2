import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const strict=process.argv.includes('--require-ready');
const checks=[];
const check=(name,ok,detail)=>checks.push({name,ok,detail});
check('Node',Number(process.versions.node.split('.')[0])>=22,process.versions.node);
for(const name of ['core','android','cli']){
  const path=join(root,'node_modules/@capacitor',name,'package.json');
  check('@capacitor/'+name,existsSync(path),existsSync(path)?JSON.parse(readFileSync(path,'utf8')).version:'dependência ausente');
}
const java=spawnSync('java',['-version'],{encoding:'utf8'});
const javaVersion=(java.stderr||java.stdout||'').match(/version "(\d+)/)?.[1];
check('JDK para Capacitor 8',Number(javaVersion)>=21,javaVersion?`Java ${javaVersion}; usar o JDK compatível fornecido pelo Android Studio`:'java não localizado');
const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT;
check('Android SDK',!!sdk&&existsSync(sdk),sdk?'ANDROID_HOME/ANDROID_SDK_ROOT configurado':'configure ANDROID_HOME');
const adb=sdk&&join(sdk,'platform-tools',process.platform==='win32'?'adb.exe':'adb');
check('ADB',!!adb&&existsSync(adb),'necessário para instalar e testar no tablet');
const platforms=sdk&&join(sdk,'platforms');
check('Plataforma API 36',!!platforms&&existsSync(join(platforms,'android-36')),'Capacitor 8: instale a plataforma via SDK Manager');
const buildTools=sdk&&join(sdk,'build-tools');
check('Build Tools',!!buildTools&&existsSync(buildTools)&&readdirSync(buildTools).length>0,'instale via SDK Manager');
check('Entrada exclusiva do leitor',existsSync(join(root,'app/leitor/page.tsx'))&&existsSync(join(root,'components/estudapro/reader-app.tsx')),'/leitor: biblioteca, marcações, flashcards e histórico de leitura; ainda é uma entrada web autenticada');
check('Bundle Android',existsSync(join(root,'mobile-dist/index.html')),'gerar com pnpm mobile:build; a presença do bundle não confirma integração do leitor');
check('Projeto Gradle',existsSync(join(root,'android/gradlew')),'estrutura nativa; sincronização dos assets ainda depende do bundle autenticado');

// This is an implementation milestone, not a flag to flip in order to build.
// Replace this explicit block only when the audited integration is implemented.
check('Integração Android de autenticação/API',false,'Login Supabase local preparado. PENDENTE: gravação autenticada, vínculo validado e transporte completo de PDFs, anotações, flashcards e tempo.');
for(const item of checks)console.log(`${item.ok?'OK':'PENDENTE'} | ${item.name} | ${item.detail}`);
const ready=checks.every(item=>item.ok);
console.log(ready?'Pré-requisitos conferidos; isso não certifica o APK.':'APK não pronto. Consulte docs/ANDROID-READER.md. Nenhuma compilação foi declarada.');
if(strict&&!ready)process.exitCode=1;

import './ui/styles.css';
import './ui/print.css';

if ('serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').then(reg=>{
    const display=()=> {
      if (!reg.waiting || document.getElementById('sw-update')) return;
      const box=document.createElement('aside');box.id='sw-update';box.className='app-toast';box.setAttribute('role','status');
      const label=document.createElement('span');label.textContent=document.documentElement.lang==='ar'?'نسخة جديدة متاحة.':'An update is available.';
      const button=document.createElement('button');button.className='btn';button.textContent=document.documentElement.lang==='ar'?'تحديث':'Update';
      button.onclick = async()=>{const {hasOpenExam}=await import('./storage/db.js');if(await hasOpenExam()){label.textContent='أكمل الاختبار قبل التحديث / Complete the exam first';return;}if(!confirm('تحديث الصفحة بعد حفظ عملك؟ / Update after saving your work?'))return;navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});reg.waiting?.postMessage({type:'SKIP_WAITING'});};
      box.append(label,button);document.body.append(box);
    };
    display();reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',()=>{if(navigator.serviceWorker.controller)display();}));
    const update=()=>void reg.update().catch(console.error);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')update();});
    setInterval(update,3600000);
  }).catch(console.error);
}
const root = document.getElementById('app');

function showGlobalError(error: unknown, arMessage: string, enMessage: string): void {
  console.error('Unhandled application error', error);
  const notice = document.createElement('div');
  notice.className = 'app-toast';
  notice.setAttribute('role', 'alert');
  notice.textContent =
    document.documentElement.lang === 'en' ? enMessage : arMessage;
  document.body.appendChild(notice);
}

window.onerror = (message, source, line, column, error) => {
  showGlobalError(
    error ?? { message, source, line, column },
    'حدث خطأ غير متوقع. أعد فتح الصفحة.',
    'An unexpected error occurred. Reopen the page.'
  );
  return true;
};

window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
  showGlobalError(
    event.reason,
    'تعذر إكمال العملية. بياناتك المحفوظة لم تتغير.',
    'The operation could not be completed. Your saved data was not changed.'
  );
});

void import('./ui/app.js')
  .then(({ initApp }) => initApp())
  .catch((err: unknown) => {
    console.error('Application module failed to load', err);
    if (!root) return;
    root.textContent =
      document.documentElement.lang === 'en'
        ? 'The application could not start. Reload the page.'
        : 'تعذر بدء التطبيق. أعد تحميل الصفحة.';
  });
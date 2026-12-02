(() => {
  const status = document.getElementById('status');
  const save = document.getElementById('save');
  const launch = document.getElementById('launch');
  const progress = document.getElementById('progress');
  const help = document.getElementById('homeHelp');
  const download = document.getElementById('download');
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const iphone = /iPhone|iPod|iPad/.test(navigator.userAgent) ||
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  let worker = null;
  let storing = false;

  help.hidden = installed || !iphone;
  download.hidden = !installed;
  function finish(autoOpen) {
    storing = false;
    progress.hidden = true;
    save.hidden = true;
    launch.hidden = false;
    document.getElementById('downloadTitle').textContent = '게임을 저장했습니다';
    document.getElementById('downloadHint').textContent = '인터넷 없이 플레이할 수 있습니다.';
    status.textContent = '오프라인 실행 준비가 끝났습니다.';
    if (autoOpen && installed) location.replace('./play.html');
  }
  function failure(message) {
    storing = false;
    progress.hidden = true;
    save.hidden = false;
    save.disabled = false;
    save.textContent = '다시 저장';
    document.getElementById('downloadTitle').textContent = '저장을 완료해 주세요';
    status.textContent = message;
  }
  function start() {
    if (!worker || storing) return;
    storing = true;
    save.disabled = true;
    save.hidden = true;
    download.hidden = false;
    progress.hidden = false;
    status.textContent = '게임 파일을 저장하고 있습니다.';
    worker.postMessage({type:'save'});
  }
  async function connect() {
    if (!isSecureContext || !('serviceWorker' in navigator) || !('caches' in window)) {
      status.textContent = 'Safari에서 설치용 HTTPS 링크를 열어 주세요.';
      return;
    }
    navigator.serviceWorker.addEventListener('message', ({data}) => {
      if (data?.type === 'ready') {
        finish(true);
      } else if (data?.type === 'state') {
        if (data.complete) { finish(true); return; }
        const size = Math.ceil(data.bytes / 1048576);
        status.textContent = '게임 저장에 약 ' + size + ' MiB가 필요합니다.';
        if (installed) start();
        else if (!iphone) {
          save.hidden = false;
          save.disabled = false;
        }
      } else if (data?.type === 'progress') {
        progress.hidden = false;
        progress.max = data.totalBytes;
        progress.value = data.savedBytes;
        status.textContent = '저장 중 · ' + Math.floor(data.savedBytes / 1048576) +
          ' / ' + Math.ceil(data.totalBytes / 1048576) + ' MiB';
      } else if (data?.type === 'error') failure(data.message);
    });
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'});
      worker = (await navigator.serviceWorker.ready).active || registration.active;
      worker.postMessage({type:'state'});
    } catch {
      failure('인터넷 연결을 확인한 뒤 다시 열어 주세요.');
    }
  }
  save.addEventListener('click', () => worker ? start() : connect());
  connect();
})();

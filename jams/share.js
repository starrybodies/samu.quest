'use strict';

const share = document.getElementById('share-archive');
const status = document.getElementById('share-status');
let noticeTimer;
share.hidden = false;
share.addEventListener('click', async () => {
  const url = new URL(location.pathname, location.origin).href;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Jam Sessions', url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = 'Archive link copied';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { status.textContent = ''; }, 2500);
  } catch {
    const input = document.getElementById('archive-url');
    input.value = url;
    document.getElementById('share-dialog').showModal();
    input.focus();
    input.select();
  }
});

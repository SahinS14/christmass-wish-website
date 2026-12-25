(() => {
  const storageKey = 'saxmi-response-v1';
  const flow = document.getElementById('responseFlow');
  const form = document.getElementById('responseForm');
  const title = document.getElementById('responseTitle');
  const hint = document.getElementById('responseHint');
  const text = document.getElementById('responseText');
  const submit = document.getElementById('responseSubmit');
  const error = document.getElementById('responseError');
  const done = document.getElementById('responseDone');
  const close = document.getElementById('responseClose');
  let state = { stage: 'wish', wishDraft: '', messageDraft: '' };
  try { state = { ...state, ...JSON.parse(localStorage.getItem(storageKey) || '{}') }; } catch {}
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  }
  function render() {
    error.textContent = '';
    const complete = state.stage === 'done';
    form.hidden = complete;
    done.hidden = !complete;
    if (complete) {
      title.textContent = 'Saved with love ❤️';
      hint.textContent = 'Your words have been saved for Sahin.';
    } else if (state.stage === 'message') {
      title.textContent = 'Any message for your handsome Kuchu Puchu? 🥺❤️';
      hint.textContent = 'Your wish has been saved ❤️ Write anything you want him to know. You can leave this blank if you like.';
      text.value = state.messageDraft || '';
      submit.textContent = 'Save my message 💌';
    } else {
      title.textContent = 'Make a wish, my baby ✨';
      hint.textContent = 'Tell me your Christmas wish. Whatever is in your heart, write it here.';
      text.value = state.wishDraft || '';
      submit.textContent = 'Save my wish ❤️';
    }
  }
  window.openResponseFlow = () => {
    render();
    flow.hidden = false;
    if (state.stage !== 'done') text.focus();
  };
  close.addEventListener('click', () => { flow.hidden = true; });
  document.getElementById('responseFinish').addEventListener('click', () => { flow.hidden = true; });
  text.addEventListener('input', () => {
    if (state.stage === 'message') state.messageDraft = text.value;
    else state.wishDraft = text.value;
    persist();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const stage = state.stage;
    if (stage === 'wish' && !text.value.trim()) {
      error.textContent = 'Please write your wish first.';
      return;
    }
    submit.disabled = true;
    error.textContent = '';
    try {
      const response = await fetch('/api/wishes', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, id: state.id, text: text.value })
      });
      const result = await response.json();
      if (!response.ok || !result.saved) throw new Error(result.error || 'Could not save. Please try again.');
      if (stage === 'wish') {
        state = { stage: 'message', id: result.id, messageDraft: '' };
      } else {
        state = { stage: 'done', id: state.id };
      }
      persist();
      render();
      if (state.stage === 'message') text.focus();
    } catch (err) {
      error.textContent = 'Could not confirm the save. Please try again.';
    } finally { submit.disabled = false; }
  });
  if (state.stage === 'message' && state.id) window.openResponseFlow();
})();

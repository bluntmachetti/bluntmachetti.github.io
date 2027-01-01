(function () {
  'use strict';

  var feedback = document.getElementById('feedback');
  if (!feedback) return;

  var copy = feedback.querySelector('.feedback-copy');
  var reference = feedback.querySelector('#feedback-reference');
  var copyStatus = feedback.querySelector('.feedback-copy-status');

  if (copy && reference && copyStatus) {
    copy.hidden = false;
    copy.addEventListener('click', async function () {
      try {
        if (!navigator.clipboard) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(reference.value);
        copyStatus.textContent = 'Article reference copied.';
      } catch (_) {
        reference.focus();
        reference.select();
        copyStatus.textContent = 'Article reference selected. Copy it before opening the contact form.';
      }
    });
  }

  var discussion = feedback.querySelector('.feedback-discussion');
  if (!discussion) return;
  var container = discussion.querySelector('.giscus');
  var status = discussion.querySelector('.feedback-discussion-status');
  var retry = discussion.querySelector('.feedback-retry');
  var requested = false;

  function loadDiscussion() {
    if (!discussion.open || requested) return;
    requested = true;
    retry.hidden = true;
    status.textContent = 'Loading the public discussion…';

    var script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    var config = {
      repo: discussion.dataset.repo,
      'repo-id': discussion.dataset.repoId,
      category: discussion.dataset.category,
      'category-id': discussion.dataset.categoryId,
      mapping: 'specific',
      term: discussion.dataset.term,
      strict: '1',
      'reactions-enabled': '0',
      'emit-metadata': '0',
      'input-position': 'top',
      theme: 'dark_dimmed',
      lang: 'en',
      loading: 'lazy'
    };
    Object.keys(config).forEach(function (key) {
      script.setAttribute('data-' + key, config[key]);
    });
    script.crossOrigin = 'anonymous';
    script.async = true;

    script.addEventListener('load', function () {
      status.textContent = '';
    });
    script.addEventListener('error', function () {
      script.remove();
      requested = false;
      status.textContent = 'Could not load the discussion. Use the GitHub link or try again.';
      retry.hidden = false;
    });
    container.appendChild(script);
  }

  // No connection to giscus.app until someone deliberately opens the public panel.
  discussion.addEventListener('toggle', loadDiscussion);
  retry.addEventListener('click', loadDiscussion);
  loadDiscussion();
}());

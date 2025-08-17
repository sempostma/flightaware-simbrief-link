// Background service worker (MV3)
// Listens for messages from the content script for future conversion tasks.

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'FA_SB_CONVERT_CLICKED') {
    // Placeholder: real logic will be implemented later using user's spec
    console.log('[background] Convert clicked from', sender.tab?.url);
    sendResponse({ ok: true });
  }
  // Returning true indicates we'll respond asynchronously if needed
  return false;
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('AI Form Filler Assistant installed successfully');
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getData') {
    chrome.storage.local.get(['formFillerData'], (result) => {
      sendResponse({ data: result.formFillerData });
    });
    return true;
  }
  
  if (request.action === 'saveData') {
    chrome.storage.local.set({ formFillerData: request.data }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

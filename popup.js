const STORAGE_KEY = 'formFillerData';
const OPENAI_API_KEY = 'OPENAI_API_KEY';

const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const fillFormBtn = document.getElementById('fill-form-btn');
const saveDataBtn = document.getElementById('save-data-btn');
const chatInput = document.getElementById('chat-input');
const sendChatBtn = document.getElementById('send-chat-btn');
const chatMessages = document.getElementById('chat-messages');
const fillStatus = document.getElementById('fill-status');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const targetTab = tab.dataset.tab;
    
    tabs.forEach(t => t.classList.remove('active'));
    tabContents.forEach(tc => tc.classList.remove('active'));
    
    tab.classList.add('active');
    document.getElementById(`${targetTab}-tab`).classList.add('active');
  });
});

async function loadStoredData() {
  const result = await chrome.storage.local.get([STORAGE_KEY]);
  const data = result[STORAGE_KEY] || {};
  
  document.getElementById('full-name').value = data.fullName || '';
  document.getElementById('email').value = data.email || '';
  document.getElementById('phone').value = data.phone || '';
  document.getElementById('address').value = data.address || '';
  document.getElementById('city').value = data.city || '';
  document.getElementById('state').value = data.state || '';
  document.getElementById('zip').value = data.zip || '';
  document.getElementById('country').value = data.country || '';
  document.getElementById('company').value = data.company || '';
  document.getElementById('job-title').value = data.jobTitle || '';
}

async function saveData() {
  const data = {
    fullName: document.getElementById('full-name').value,
    email: document.getElementById('email').value,
    phone: document.getElementById('phone').value,
    address: document.getElementById('address').value,
    city: document.getElementById('city').value,
    state: document.getElementById('state').value,
    zip: document.getElementById('zip').value,
    country: document.getElementById('country').value,
    company: document.getElementById('company').value,
    jobTitle: document.getElementById('job-title').value
  };
  
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
  showStatus('Data saved successfully!', 'success');
}

function showStatus(message, type) {
  fillStatus.textContent = message;
  fillStatus.className = `status-message ${type}`;
  fillStatus.style.display = 'block';
  setTimeout(() => {
    fillStatus.style.display = 'none';
    fillStatus.className = 'status-message';
  }, 3000);
}

async function fillCurrentForm() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    const data = result[STORAGE_KEY];
    
    if (!data || Object.keys(data).length === 0) {
      showStatus('No data stored. Please add your information first.', 'error');
      return;
    }
    
    await chrome.tabs.sendMessage(tab.id, {
      action: 'fillForm',
      data: data
    });
    
    showStatus('Form filled successfully!', 'success');
  } catch (error) {
    console.error('Error filling form:', error);
    showStatus('Error filling form. Make sure you are on a webpage with a form.', 'error');
  }
}

async function sendChatMessage() {
  const message = chatInput.value.trim();
  if (!message) return;
  
  addChatMessage(message, 'user');
  chatInput.value = '';
  sendChatBtn.disabled = true;
  
  try {
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    const userData = result[STORAGE_KEY] || {};
    
    const response = await fetch('http://localhost:3000/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: message,
        userData: userData
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to get response from chatbot');
    }
    
    const data = await response.json();
    
    addChatMessage(data.reply, 'bot');
    
    if (data.updatedData) {
      await chrome.storage.local.set({ [STORAGE_KEY]: data.updatedData });
      await loadStoredData();
    }
  } catch (error) {
    console.error('Chat error:', error);
    addChatMessage('Sorry, I encountered an error. Make sure the backend server is running.', 'bot');
  } finally {
    sendChatBtn.disabled = false;
    chatInput.focus();
  }
}

function addChatMessage(text, sender) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${sender}`;
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  contentDiv.textContent = text;
  
  messageDiv.appendChild(contentDiv);
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

fillFormBtn.addEventListener('click', fillCurrentForm);
saveDataBtn.addEventListener('click', saveData);
sendChatBtn.addEventListener('click', sendChatMessage);

chatInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !sendChatBtn.disabled) {
    sendChatMessage();
  }
});

loadStoredData();

const API_BASE = 'https://7430a1c8-d482-4374-a918-7ca01cc0b438-00-2wve1lsjoogvt.worf.replit.dev';

const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const fillFormBtn = document.getElementById('fill-form-btn');
const fillStatus = document.getElementById('fill-status');
const dataStatus = document.getElementById('data-status');
const extractBtn = document.getElementById('extract-btn');
const dataDump = document.getElementById('data-dump');
const extractStatus = document.getElementById('extract-status');
const qaSection = document.getElementById('qa-section');
const customQaList = document.getElementById('custom-qa-list');

const qaModal = document.getElementById('qa-modal');
const settingsModal = document.getElementById('settings-modal');
const addQaBtn = document.getElementById('add-qa-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelQaBtn = document.getElementById('cancel-qa-btn');
const saveQaBtn = document.getElementById('save-qa-btn');
const newQuestionInput = document.getElementById('new-question');
const newAnswerInput = document.getElementById('new-answer');

const settingsBtn = document.getElementById('settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const closeSettingsFooterBtn = document.getElementById('close-settings-footer-btn');
const apiStatusDiv = document.getElementById('api-status');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const targetTab = tab.dataset.tab;
    
    tabs.forEach(t => t.classList.remove('active'));
    tabContents.forEach(tc => tc.classList.remove('active'));
    
    tab.classList.add('active');
    document.getElementById(`${targetTab}-tab`).classList.add('active');
  });
});

function openQaModal() {
  qaModal.classList.add('active');
  newQuestionInput.value = '';
  newAnswerInput.value = '';
  newQuestionInput.focus();
}

function closeQaModal() {
  qaModal.classList.remove('active');
}

function openSettingsModal() {
  settingsModal.classList.add('active');
  checkApiStatus();
}

function closeSettingsModal() {
  settingsModal.classList.remove('active');
}

async function checkApiStatus() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    if (response.ok) {
      apiStatusDiv.textContent = '✓ Server connected. Smart Extract is ready to use.';
      apiStatusDiv.className = 'api-status configured';
    } else {
      throw new Error('Server not responding');
    }
  } catch (error) {
    apiStatusDiv.textContent = '⚠ Cannot connect to server. Please check if it is running.';
    apiStatusDiv.className = 'api-status not-configured';
  }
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
    
    const response = await fetch(`${API_BASE}/api/qa-pairs`);
    if (!response.ok) throw new Error('Failed to fetch data');
    const qaPairs = await response.json();
    
    if (!qaPairs || qaPairs.length === 0) {
      showStatus('No data stored. Please add your information in "My Data" tab first.', 'error');
      return;
    }
    
    await chrome.tabs.sendMessage(tab.id, {
      action: 'fillForm',
      data: qaPairs
    });
    
    showStatus('Form filled successfully!', 'success');
  } catch (error) {
    console.error('Error filling form:', error);
    showStatus('Error filling form. Make sure you are on a webpage with a form.', 'error');
  }
}

async function extractDataFromText() {
  const textData = dataDump.value.trim();
  
  if (!textData) {
    showExtractStatus('Please paste some text to extract data from.', 'error');
    return;
  }
  
  extractBtn.disabled = true;
  extractBtn.textContent = 'Extracting...';
  showExtractStatus('Processing your text with AI...', 'success');
  qaSection.innerHTML = '';
  
  try {
    const response = await fetch(`${API_BASE}/extract`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ textData: textData })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to extract data');
    }
    
    const result = await response.json();
    
    if (result.qaPairs && result.qaPairs.length > 0) {
      const previewDiv = document.createElement('div');
      previewDiv.className = 'extracted-data-preview';
      previewDiv.innerHTML = `
        <h4>Extracted ${result.qaPairs.length} Data Points</h4>
        <p>Click "Save" on each item to add it to your data, or "Save All" to save everything.</p>
        <button id="save-all-qa" class="primary-btn save-all-btn">Save All</button>
      `;
      qaSection.appendChild(previewDiv);
      
      result.qaPairs.forEach((qa, index) => {
        const qaItem = document.createElement('div');
        qaItem.className = 'qa-item';
        qaItem.innerHTML = `
          <div class="qa-question"><strong>Q:</strong> ${qa.question}</div>
          <div class="qa-answer"><strong>A:</strong> ${qa.answer}</div>
          <button class="save-qa-btn" data-index="${index}" data-question="${encodeURIComponent(qa.question)}" data-answer="${encodeURIComponent(qa.answer)}">Save</button>
        `;
        qaSection.appendChild(qaItem);
      });
      
      document.querySelectorAll('.save-qa-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const question = decodeURIComponent(e.target.dataset.question);
          const answer = decodeURIComponent(e.target.dataset.answer);
          await addQAPair(question, answer, true);
          e.target.textContent = 'Saved!';
          e.target.disabled = true;
        });
      });
      
      document.getElementById('save-all-qa').addEventListener('click', async () => {
        const buttons = document.querySelectorAll('.save-qa-btn:not(:disabled)');
        for (const btn of buttons) {
          const question = decodeURIComponent(btn.dataset.question);
          const answer = decodeURIComponent(btn.dataset.answer);
          await addQAPair(question, answer, true);
          btn.textContent = 'Saved!';
          btn.disabled = true;
        }
        showExtractStatus('All data saved successfully!', 'success');
      });
    }
    
    showExtractStatus('Data extracted successfully!', 'success');
  } catch (error) {
    console.error('Extract error:', error);
    showExtractStatus(error.message || 'Error extracting data. Check Settings for API key info.', 'error');
  } finally {
    extractBtn.disabled = false;
    extractBtn.innerHTML = '<span class="btn-icon">🧠</span> Extract Data';
  }
}

function showExtractStatus(message, type) {
  extractStatus.textContent = message;
  extractStatus.className = `status-message ${type}`;
  extractStatus.style.display = 'block';
  setTimeout(() => {
    extractStatus.style.display = 'none';
    extractStatus.className = 'status-message';
  }, 5000);
}

function showDataStatus(message, type) {
  dataStatus.textContent = message;
  dataStatus.className = `status-message ${type}`;
  dataStatus.style.display = 'block';
  setTimeout(() => {
    dataStatus.style.display = 'none';
    dataStatus.className = 'status-message';
  }, 3000);
}

async function loadQAPairs() {
  try {
    const response = await fetch(`${API_BASE}/api/qa-pairs`);
    if (!response.ok) throw new Error('Failed to load data');
    const qaList = await response.json();
    renderQAList(qaList);
  } catch (error) {
    console.error('Error loading data:', error);
    customQaList.innerHTML = '<p class="empty-qa-message">Error loading data. Please check server connection.</p>';
  }
}

function renderQAList(qaList) {
  customQaList.innerHTML = '';
  
  if (qaList.length === 0) {
    customQaList.innerHTML = '<p class="empty-qa-message">No data yet. Click "+ Add Data" to add your information!</p>';
    return;
  }
  
  qaList.forEach((qa) => {
    const qaItem = document.createElement('div');
    qaItem.className = 'custom-qa-item';
    qaItem.innerHTML = `
      <div class="qa-content">
        <div class="qa-question"><strong>Q:</strong> ${qa.question}</div>
        <div class="qa-answer"><strong>A:</strong> ${qa.answer}</div>
      </div>
      <button class="delete-qa-btn" data-id="${qa.id}" title="Delete">×</button>
    `;
    customQaList.appendChild(qaItem);
  });
  
  document.querySelectorAll('.delete-qa-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = parseInt(e.target.dataset.id);
      await deleteQAPair(id);
    });
  });
}

async function addQAPair(question, answer, fromExtract = false) {
  if (!question || !answer) {
    if (fromExtract) {
      showExtractStatus('Please enter both a question and answer.', 'error');
    } else {
      showDataStatus('Please enter both a question and answer.', 'error');
    }
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE}/api/qa-pairs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, answer })
    });
    
    if (!response.ok) throw new Error('Failed to add data');
    
    await loadQAPairs();
    
    if (!fromExtract) {
      closeQaModal();
      showDataStatus('Data added!', 'success');
    }
  } catch (error) {
    console.error('Error adding data:', error);
    if (fromExtract) {
      showExtractStatus('Error adding data.', 'error');
    } else {
      showDataStatus('Error adding data.', 'error');
    }
  }
}

async function deleteQAPair(id) {
  try {
    const response = await fetch(`${API_BASE}/api/qa-pairs/${id}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) throw new Error('Failed to delete data');
    
    await loadQAPairs();
    showDataStatus('Data deleted.', 'success');
  } catch (error) {
    console.error('Error deleting data:', error);
    showDataStatus('Error deleting data.', 'error');
  }
}

function handleSaveQA() {
  const question = newQuestionInput.value.trim();
  const answer = newAnswerInput.value.trim();
  addQAPair(question, answer);
}

addQaBtn.addEventListener('click', openQaModal);
closeModalBtn.addEventListener('click', closeQaModal);
cancelQaBtn.addEventListener('click', closeQaModal);
saveQaBtn.addEventListener('click', handleSaveQA);

settingsBtn.addEventListener('click', openSettingsModal);
closeSettingsBtn.addEventListener('click', closeSettingsModal);
closeSettingsFooterBtn.addEventListener('click', closeSettingsModal);

qaModal.addEventListener('click', (e) => {
  if (e.target === qaModal) closeQaModal();
});

settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) closeSettingsModal();
});

newAnswerInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSaveQA();
  }
});

fillFormBtn.addEventListener('click', fillCurrentForm);
extractBtn.addEventListener('click', extractDataFromText);

loadQAPairs();

const API_BASE = 'https://7430a1c8-d482-4374-a918-7ca01cc0b438-00-2wve1lsjoogvt.worf.replit.dev';

const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const fillFormBtn = document.getElementById('fill-form-btn');
const saveDataBtn = document.getElementById('save-data-btn');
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
      const data = await response.json();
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

async function loadStoredData() {
  try {
    const response = await fetch(`${API_BASE}/api/user-data`);
    if (!response.ok) throw new Error('Failed to load data');
    const data = await response.json();
    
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
  } catch (error) {
    console.error('Error loading data:', error);
  }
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
  
  try {
    const response = await fetch(`${API_BASE}/api/user-data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) throw new Error('Failed to save data');
    showDataStatus('Data saved successfully!', 'success');
  } catch (error) {
    console.error('Error saving data:', error);
    showDataStatus('Error saving data. Please try again.', 'error');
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
    
    const response = await fetch(`${API_BASE}/api/user-data`);
    if (!response.ok) throw new Error('Failed to fetch data');
    const data = await response.json();
    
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
    
    if (result.extractedData) {
      await loadStoredData();
      
      const previewDiv = document.createElement('div');
      previewDiv.className = 'extracted-data-preview';
      previewDiv.innerHTML = `
        <h4>Data Extracted & Saved!</h4>
        <p>Your data has been updated in the database.</p>
      `;
      qaSection.appendChild(previewDiv);
    }
    
    if (result.questions && result.questions.length > 0) {
      result.questions.forEach(qa => {
        const qaItem = document.createElement('div');
        qaItem.className = 'qa-item';
        qaItem.innerHTML = `
          <div class="qa-question">Q: ${qa.question}</div>
          <div class="qa-answer">A: ${qa.answer}</div>
          <button class="save-qa-btn" data-question="${encodeURIComponent(qa.question)}" data-answer="${encodeURIComponent(qa.answer)}">Save to My Q&A</button>
        `;
        qaSection.appendChild(qaItem);
      });
      
      document.querySelectorAll('.save-qa-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const question = decodeURIComponent(e.target.dataset.question);
          const answer = decodeURIComponent(e.target.dataset.answer);
          await addCustomQA(question, answer, true);
          e.target.textContent = 'Saved!';
          e.target.disabled = true;
        });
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

async function loadCustomQA() {
  try {
    const response = await fetch(`${API_BASE}/api/qa-pairs`);
    if (!response.ok) throw new Error('Failed to load Q&A pairs');
    const qaList = await response.json();
    renderCustomQAList(qaList);
  } catch (error) {
    console.error('Error loading Q&A pairs:', error);
    customQaList.innerHTML = '<p class="empty-qa-message">Error loading Q&A pairs.</p>';
  }
}

function renderCustomQAList(qaList) {
  customQaList.innerHTML = '';
  
  if (qaList.length === 0) {
    customQaList.innerHTML = '<p class="empty-qa-message">No Q&A pairs yet. Click "Add New Q&A Pair" above to create one!</p>';
    return;
  }
  
  qaList.forEach((qa) => {
    const qaItem = document.createElement('div');
    qaItem.className = 'custom-qa-item';
    qaItem.innerHTML = `
      <div class="qa-content">
        <div class="qa-question">Q: ${qa.question}</div>
        <div class="qa-answer">A: ${qa.answer}</div>
      </div>
      <button class="delete-qa-btn" data-id="${qa.id}" title="Delete this Q&A">×</button>
    `;
    customQaList.appendChild(qaItem);
  });
  
  document.querySelectorAll('.delete-qa-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = parseInt(e.target.dataset.id);
      await deleteCustomQA(id);
    });
  });
}

async function addCustomQA(question, answer, fromExtract = false) {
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
    
    if (!response.ok) throw new Error('Failed to add Q&A pair');
    
    await loadCustomQA();
    
    if (!fromExtract) {
      closeQaModal();
      showDataStatus('Q&A pair added!', 'success');
    }
  } catch (error) {
    console.error('Error adding Q&A pair:', error);
    if (fromExtract) {
      showExtractStatus('Error adding Q&A pair.', 'error');
    } else {
      showDataStatus('Error adding Q&A pair.', 'error');
    }
  }
}

async function deleteCustomQA(id) {
  try {
    const response = await fetch(`${API_BASE}/api/qa-pairs/${id}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) throw new Error('Failed to delete Q&A pair');
    
    await loadCustomQA();
    showDataStatus('Q&A pair deleted.', 'success');
  } catch (error) {
    console.error('Error deleting Q&A pair:', error);
    showDataStatus('Error deleting Q&A pair.', 'error');
  }
}

function handleSaveQA() {
  const question = newQuestionInput.value.trim();
  const answer = newAnswerInput.value.trim();
  addCustomQA(question, answer);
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
saveDataBtn.addEventListener('click', saveData);
extractBtn.addEventListener('click', extractDataFromText);

loadStoredData();
loadCustomQA();

// ===================================================
// OmniChat AI — Chatbot JavaScript
// ===================================================

let currentAgent = 'general';
let charts = {};

const agentConfig = {
  general: {
    botName: 'OmniBot',
    greeting: 'Hello! I am OmniBot. Ask me anything about our services or configuration.',
    status: 'Online | General Help',
    avatar: '🤖',
    questions: {
      services: 'We offer standard cloud hosting, multi-agent AI automation, and customer support integration tools.',
      price: 'Our plans start from $29/mo for standard startups up to $299/mo for enterprise clusters.',
      developer: 'Developer access token can be provisioned in the settings panel of your profile.',
      hello: 'Hello there! Hope you are having a wonderful day. How can I assist you?'
    }
  },
  billing: {
    botName: 'FinAgent',
    greeting: 'Welcome to Billing Support. How can I assist with your invoice or subscriptions today?',
    status: 'Online | Billing & Finance',
    avatar: '💳',
    questions: {
      services: 'For corporate enterprise billing, we accept bank transfers, card payments, and corporate line credit.',
      price: 'You can check your detailed usage invoices under the billing tab in your profile dashboard.',
      developer: 'API usage bills are computed on monthly quota units. Check rates under the developer rates page.',
      hello: 'Welcome back. Do you have questions regarding recent payment transactions?'
    }
  },
  tech: {
    botName: 'SysTech',
    greeting: 'SysTech agent online. Please state your system error logs or ticket details.',
    status: 'Online | Technical Support',
    avatar: '💻',
    questions: {
      services: 'We support WebSockets, REST APIs, Webhook triggers, and dynamic vector stores (FAISS/Pinecone).',
      price: 'Infrastructure API pricing is transactional ($0.002 per token unit match).',
      developer: 'To authenticate, send "Authorization: Bearer <token>" in your websocket connection headers.',
      hello: 'System status looks nominal. Do you have any technical bug logs to report?'
    }
  },
  sales: {
    botName: 'GrowBot',
    greeting: 'Hi! Let\'s scale your customer operations together. Ready to explore custom enterprise deals?',
    status: 'Online | Sales & Growth',
    avatar: '🚀',
    questions: {
      services: 'We offer dedicated GPU nodes, custom RAG integrations, and custom SLA contracts.',
      price: 'Let me route you to our regional sales director to discuss volume-based discount options!',
      developer: 'We provide unlimited testing sandbox keys for certified partners. Contact partnership team.',
      hello: 'Hi! I can schedule a quick 10-minute live product demo for your organization.'
    }
  }
};

const sentimentRules = [
  { keywords: ['bad', 'hate', 'worse', 'slow', 'fail', 'worst', 'stupid', 'rubbish', 'error', 'broken', 'useless'], value: 'negative', score: -0.7 },
  { keywords: ['great', 'excellent', 'love', 'perfect', 'awesome', 'amazing', 'helpful', 'good', 'superb'], value: 'positive', score: 0.8 },
];

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  setupHamburger();
  generateMockAnalytics();
});

// ===== NAVIGATION =====
function showSection(section) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(`section-${section}`)?.classList.add('active');

  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.querySelector(`.nav-link[onclick*="${section}"]`)?.classList.add('active');

  if (section === 'analytics') {
    setTimeout(loadAnalyticsCharts, 150);
  }

  // Hamburger close
  document.getElementById('navLinks').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setupHamburger() {
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });
}

// ===== SIMULATOR AGENT SELECTION =====
function setSimulatedAgent(agent, element) {
  currentAgent = agent;
  document.querySelectorAll('.agent-pill').forEach(p => p.classList.remove('active'));
  element.classList.add('active');

  // Log action
  addInspectorLog(`Switching target route to [${agentConfig[agent].botName}] agent.`, 'system');

  // Update widget UI
  const config = agentConfig[agent];
  document.getElementById('widgetBotName').textContent = config.botName;
  document.getElementById('widgetSubStatus').innerHTML = `<span class="pulse-dot"></span> Online | ${config.status.split('|')[1].trim()}`;
  document.getElementById('widgetAvatar').textContent = config.avatar;

  resetChatHistory();
}

function resetChatHistory() {
  const config = agentConfig[currentAgent];
  const messages = document.getElementById('chatMessagesBody');
  messages.innerHTML = `
    <div class="msg bot">
      <div class="msg-avatar">${config.avatar}</div>
      <div class="msg-bubble">${config.greeting}</div>
    </div>
  `;
  addInspectorLog(`Chat context cleared. Initialized greeting for agent [${config.botName}].`, 'system');
}

// ===== INSIGHTS INSPECTOR LOG =====
function addInspectorLog(msg, type = 'system') {
  const container = document.getElementById('inspectorLogs');
  const now = new Date();
  const time = now.toTimeString().split(' ')[0];
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.innerHTML = `<span class="log-time">[${time}]</span> ${msg}`;
  container.appendChild(entry);
  container.scrollTop = container.scrollHeight;
}

function clearInspectorLogs() {
  document.getElementById('inspectorLogs').innerHTML = `<div class="log-entry system"><span class="log-time">[${new Date().toTimeString().split(' ')[0]}]</span> Inspector log cleared.</div>`;
}

// ===== CHAT HANDLERS =====
function handleChatSubmit(event) {
  if (event.key === 'Enter') {
    sendChatMessage();
  }
}

function sendChatMessage() {
  const input = document.getElementById('chatInputField');
  const text = input.value.trim();
  if (!text) return;

  // Append user message
  appendMessage(text, 'user');
  input.value = '';

  addInspectorLog(`Incoming query: "${text}"`, 'incoming');

  // Run sentiment analyzer
  const sentiment = analyzeSentiment(text);
  addInspectorLog(`NLP Sentiment Match: [${sentiment.value}] (confidence score: ${sentiment.score})`, 'sentiment');

  // Show typing indicator
  const indicator = document.getElementById('typingIndicator');
  indicator.style.display = 'flex';
  const messages = document.getElementById('chatMessagesBody');
  messages.scrollTop = messages.scrollHeight;

  setTimeout(() => {
    indicator.style.display = 'none';

    if (sentiment.value === 'negative') {
      triggerEscalation();
    } else {
      processBotReply(text);
    }
  }, 1500);
}

function appendMessage(text, sender) {
  const messages = document.getElementById('chatMessagesBody');
  const avatar = sender === 'user' ? '👤' : agentConfig[currentAgent].avatar;
  const msgClass = sender === 'user' ? 'user' : 'bot';

  const msg = document.createElement('div');
  msg.className = `msg ${msgClass}`;
  msg.innerHTML = `
    <div class="msg-avatar">${avatar}</div>
    <div class="msg-bubble">${text}</div>
  `;
  messages.appendChild(msg);
  messages.scrollTop = messages.scrollHeight;
}

// ===== NLP SENTIMENT ANALYSIS SIMULATOR =====
function analyzeSentiment(text) {
  const lower = text.toLowerCase();
  let score = 0.1; // Default slightly positive/neutral
  let value = 'neutral';

  for (let rule of sentimentRules) {
    for (let word of rule.keywords) {
      if (lower.includes(word)) {
        score = rule.score;
        value = rule.value;
        break;
      }
    }
  }

  return { value, score };
}

// ===== BOT REPLY LOGIC (SIMULATED RAG VECTOR MATCH) =====
function processBotReply(text) {
  const config = agentConfig[currentAgent];
  const lower = text.toLowerCase();
  let reply = '';
  let matchKey = '';

  // RAG match keywords
  if (lower.includes('service') || lower.includes('what do you do') || lower.includes('work')) {
    reply = config.questions.services;
    matchKey = 'services_desc';
  } else if (lower.includes('price') || lower.includes('pricing') || lower.includes('cost') || lower.includes('money')) {
    reply = config.questions.price;
    matchKey = 'pricing_plan';
  } else if (lower.includes('dev') || lower.includes('developer') || lower.includes('api') || lower.includes('token')) {
    reply = config.questions.developer;
    matchKey = 'developer_access';
  } else {
    reply = config.questions.hello;
    matchKey = 'greeting_rule';
  }

  const confidence = (0.85 + Math.random() * 0.14).toFixed(3);
  addInspectorLog(`Vector DB hit key: "${matchKey}" (Similarity Score: ${confidence})`, 'cog');

  appendMessage(reply, 'bot');
  addInspectorLog(`Outgoing response delivered via agent [${config.botName}].`, 'system');
}

// ===== TRIGGER HUMAN ESCALATION =====
function triggerEscalation() {
  addInspectorLog(`⚠️ CRITICAL FRUSTRATION DETECTED. Terminating AI path...`, 'cog');
  addInspectorLog(`Connecting to senior support specialist...`, 'system');

  appendMessage("⚠️ Frustration detected. I am routing you to our Senior Technical Lead, Priya Sharma, immediately. One moment please...", 'bot');

  setTimeout(() => {
    appendMessage("Hi! Priya here. Sorry to hear you are facing troubles. I am reviewing your logs. How can I help you?", 'bot');
    addInspectorLog(`✅ Handover established with agent ID: AGENT_PRIYA_SHARMA`, 'system');
    showToast("Escalated to human support specialist Priya Sharma", "warning");
  }, 2000);
}

// ===== REAL-TIME ANALYTICS GENERATION =====
function generateMockAnalytics() {
  const frustrated = 5 + Math.floor(Math.random() * 15);
  document.getElementById('kpiTotalChats').textContent = (1100 + Math.floor(Math.random() * 300)).toLocaleString();
  document.getElementById('kpiFrustrated').textContent = frustrated;

  // Build handover table logs
  const logs = [
    { time: '10 mins ago', uid: 'USER-984', last: 'This API returns unauthorized token errors continuously', sentiment: 'negative', status: 'pending' },
    { time: '35 mins ago', uid: 'USER-342', last: 'Cannot process billing via card. Please cancel my account', sentiment: 'negative', status: 'resolved' },
    { time: '1 hr ago', uid: 'USER-210', last: 'Great support! Handled the custom configuration issues', sentiment: 'positive', status: 'resolved' },
    { time: '2 hrs ago', uid: 'USER-128', last: 'Where can I find the server configuration setup?', sentiment: 'neutral', status: 'resolved' },
  ];

  const body = document.getElementById('handoverTableBody');
  if (body) {
    body.innerHTML = logs.map(l => `
      <tr>
        <td>${l.time}</td>
        <td style="font-weight:600;color:var(--text-primary)">${l.uid}</td>
        <td>${l.last}</td>
        <td><span class="sentiment-badge ${l.sentiment}">${l.sentiment}</span></td>
        <td><span class="escalation-badge ${l.status}">${l.status}</span></td>
        <td><button class="btn-primary-sm" style="padding:0.25rem 0.6rem;font-size:0.7rem" onclick="showToast('Assigned to specialist','success')">Review</button></td>
      </tr>
    `).join('');
  }
}

// ===== LOAD CHART JS GRAPHICS =====
function loadAnalyticsCharts() {
  const ctx1 = document.getElementById('chatsChart')?.getContext('2d');
  if (ctx1) {
    if (charts.chats) charts.chats.destroy();
    charts.chats = new Chart(ctx1, {
      type: 'line',
      data: {
        labels: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'],
        datasets: [
          { label: 'AI Handled Chats', data: [85, 140, 210, 185, 198, 120, 60], borderColor: '#6366f1', tension: 0.3, fill: true, backgroundColor: 'rgba(99,102,241,0.05)' },
          { label: 'Human Escalations', data: [5, 12, 28, 14, 21, 8, 4], borderColor: '#ec4899', tension: 0.3, fill: true, backgroundColor: 'rgba(236,72,153,0.05)' }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 10 } } } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.02)' }, ticks: { color: '#475569' } },
          y: { grid: { color: 'rgba(255,255,255,0.02)' }, ticks: { color: '#475569' } }
        }
      }
    });
  }

  const ctx2 = document.getElementById('sentimentChart')?.getContext('2d');
  if (ctx2) {
    if (charts.sentiment) charts.sentiment.destroy();
    charts.sentiment = new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: ['Positive', 'Neutral', 'Negative'],
        datasets: [{ data: [76, 18, 6], backgroundColor: ['#10b981', '#94a3b8', '#ef4444'], borderWidth: 2, borderColor: '#030206' }]
      },
      options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 10 } } } } }
    });
  }
}

// ===== WIDGET CUSTOMIZER -----
function updateCustomizerWidget() {
  const name = document.getElementById('cfgBotName').value;
  const msg = document.getElementById('cfgGreeting').value;
  const color = document.getElementById('cfgThemeColor').value;
  const avatar = document.getElementById('cfgAvatar').value;
  const mode = document.querySelector('input[name="cfgThemeMode"]:checked').value;

  // Update label
  document.getElementById('cfgThemeColorLabel').textContent = color.toUpperCase();

  // Preview elements
  document.getElementById('pWidgetBotName').textContent = name;
  document.getElementById('pWidgetMsg').textContent = msg;
  document.getElementById('pWidgetHeader').style.background = color;
  document.getElementById('pWidgetAvatar').textContent = avatar;
  document.getElementById('pMsgAvatar').textContent = avatar;

  const previewWidget = document.getElementById('previewWidget');
  if (mode === 'light') {
    previewWidget.style.background = 'rgba(255,255,255,0.95)';
    previewWidget.style.borderColor = '#e2e8f0';
    previewWidget.style.color = '#0f172a';
    document.getElementById('pWidgetBotName').style.color = '#ffffff';
    document.getElementById('pWidgetMsg').style.color = '#0f172a';
    document.getElementById('pWidgetMsg').style.background = '#f1f5f9';
    document.getElementById('pWidgetMsg').style.borderColor = '#e2e8f0';
  } else {
    previewWidget.style.background = '';
    previewWidget.style.borderColor = '';
    previewWidget.style.color = '';
    document.getElementById('pWidgetBotName').style.color = '';
    document.getElementById('pWidgetMsg').style.color = '';
    document.getElementById('pWidgetMsg').style.background = '';
    document.getElementById('pWidgetMsg').style.borderColor = '';
  }
}

function saveCustomizerWidgetSettings() {
  showToast("Widget customization settings updated! 🎉", "success");
}

// ===== TOAST =====
function showToast(msg, type = 'info') {
  const existing = document.querySelector('.c-toast');
  if (existing) existing.remove();
  const colors = { success:'#10b981', error:'#ef4444', info:'#6366f1', warning:'#ec4899' };
  const toast = document.createElement('div');
  toast.className = 'c-toast';
  toast.style.cssText = `position:fixed;bottom:2rem;right:2rem;z-index:9999;background:#0d0d1a;border:1px solid ${colors[type]}40;border-left:3px solid ${colors[type]};border-radius:12px;padding:0.875rem 1.5rem;font-size:0.875rem;color:#f1f5f9;box-shadow:0 8px 32px rgba(0,0,0,0.5);max-width:320px`;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

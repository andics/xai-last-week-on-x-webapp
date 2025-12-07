// State
let podcastText = '';
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;
let isPlaying = false;

// DOM Elements
const userAvatar = document.getElementById('userAvatar');
const avatarInitial = document.getElementById('avatarInitial');
const userName = document.getElementById('userName');
const userHandle = document.getElementById('userHandle');
const statusSection = document.getElementById('statusSection');
const statusTitle = document.getElementById('statusTitle');
const statusSubtitle = document.getElementById('statusSubtitle');
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const podcastContent = document.getElementById('podcastContent');
const podcastTextEl = document.getElementById('podcastText');
const audioControls = document.getElementById('audioControls');
const playBtn = document.getElementById('playBtn');
const regenerateBtn = document.getElementById('regenerateBtn');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadUserInfo();
  await generatePodcast();
  
  // Set up event listeners
  playBtn.addEventListener('click', togglePlayback);
  regenerateBtn.addEventListener('click', regeneratePodcast);
});

// Load user information
async function loadUserInfo() {
  try {
    const response = await fetch('/api/user');
    
    if (response.ok) {
      const user = await response.json();
      
      userName.textContent = user.displayName || user.username;
      userHandle.textContent = `@${user.username}`;
      
      if (user.profileImage) {
        avatarInitial.style.display = 'none';
        const img = document.createElement('img');
        img.src = user.profileImage;
        img.alt = user.displayName;
        userAvatar.appendChild(img);
      } else {
        avatarInitial.textContent = (user.displayName || user.username).charAt(0).toUpperCase();
      }
    } else {
      // Demo mode fallback
      userName.textContent = 'Demo User';
      userHandle.textContent = '@demo_user';
      avatarInitial.textContent = 'D';
    }
  } catch (error) {
    console.error('Failed to load user info:', error);
    userName.textContent = 'User';
    userHandle.textContent = '@user';
    avatarInitial.textContent = 'U';
  }
}

// Generate podcast
async function generatePodcast() {
  try {
    updateStatus('Generating your podcast...', 'Analyzing your timeline and creating your weekly summary');
    
    const response = await fetch('/api/generate-podcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (!response.ok) {
      throw new Error('Failed to generate podcast');
    }
    
    const data = await response.json();
    
    if (data.success) {
      podcastText = data.text;
      showPodcastContent(podcastText);
    } else {
      throw new Error(data.error || 'Unknown error');
    }
  } catch (error) {
    console.error('Podcast generation error:', error);
    updateStatus('Generation failed', 'Something went wrong. Please try again.');
    progressFill.classList.remove('indeterminate');
    progressFill.style.width = '0%';
    progressText.textContent = 'Click regenerate to try again';
    
    // Show regenerate button even on error
    audioControls.classList.remove('hidden');
    playBtn.style.display = 'none';
  }
}

// Regenerate podcast
async function regeneratePodcast() {
  // Reset UI
  statusSection.classList.remove('hidden');
  progressContainer.classList.remove('hidden');
  podcastContent.classList.add('hidden');
  audioControls.classList.add('hidden');
  playBtn.style.display = 'flex';
  
  progressFill.classList.add('indeterminate');
  progressFill.style.width = '';
  
  // Stop any current playback
  stopPlayback();
  
  // Generate again
  await generatePodcast();
}

// Show podcast content
function showPodcastContent(text) {
  // Update status
  statusTitle.textContent = 'Your podcast is ready!';
  statusSubtitle.textContent = 'Listen to your personalized weekly summary';
  
  // Update progress
  progressFill.classList.remove('indeterminate');
  progressFill.style.width = '100%';
  progressText.textContent = 'Generation complete';
  
  // Format and show content
  const paragraphs = text.split('\n\n').filter(p => p.trim());
  podcastTextEl.innerHTML = paragraphs.map(p => `<p>${p.trim()}</p>`).join('');
  
  // Show content and controls
  setTimeout(() => {
    statusSection.classList.add('hidden');
    progressContainer.classList.add('hidden');
    podcastContent.classList.remove('hidden');
    audioControls.classList.remove('hidden');
  }, 800);
}

// Update status display
function updateStatus(title, subtitle) {
  statusTitle.textContent = title;
  statusSubtitle.textContent = subtitle;
}

// Toggle playback
function togglePlayback() {
  if (isPlaying) {
    pausePlayback();
  } else {
    startPlayback();
  }
}

// Start playback using browser TTS
function startPlayback() {
  if (!podcastText) return;
  
  // Cancel any ongoing speech
  speechSynthesis.cancel();
  
  // Create utterance
  currentUtterance = new SpeechSynthesisUtterance(podcastText);
  
  // Configure voice
  const voices = speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => 
    v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel'))
  ) || voices.find(v => v.lang.startsWith('en')) || voices[0];
  
  if (preferredVoice) {
    currentUtterance.voice = preferredVoice;
  }
  
  currentUtterance.rate = 0.95;
  currentUtterance.pitch = 1;
  currentUtterance.volume = 1;
  
  // Event handlers
  currentUtterance.onstart = () => {
    isPlaying = true;
    updatePlayButton();
  };
  
  currentUtterance.onend = () => {
    isPlaying = false;
    updatePlayButton();
  };
  
  currentUtterance.onerror = (event) => {
    console.error('Speech error:', event);
    isPlaying = false;
    updatePlayButton();
  };
  
  // Start speaking
  speechSynthesis.speak(currentUtterance);
}

// Pause playback
function pausePlayback() {
  speechSynthesis.pause();
  isPlaying = false;
  updatePlayButton();
}

// Stop playback
function stopPlayback() {
  speechSynthesis.cancel();
  isPlaying = false;
  currentUtterance = null;
  updatePlayButton();
}

// Update play button state
function updatePlayButton() {
  if (isPlaying) {
    playBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <rect x="6" y="4" width="4" height="16"/>
        <rect x="14" y="4" width="4" height="16"/>
      </svg>
      <span>Pause</span>
    `;
  } else {
    playBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z"/>
      </svg>
      <span>Play</span>
    `;
  }
}

// Load voices when available
if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = () => {
    // Voices are now loaded
  };
}

// Mouse parallax for blobs
document.addEventListener('mousemove', (e) => {
  const blobs = document.querySelectorAll('.blob');
  const x = e.clientX / window.innerWidth;
  const y = e.clientY / window.innerHeight;
  
  blobs.forEach((blob, index) => {
    const speed = (index + 1) * 0.3;
    const offsetX = (x - 0.5) * speed * 20;
    const offsetY = (y - 0.5) * speed * 20;
    
    blob.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
  });
});


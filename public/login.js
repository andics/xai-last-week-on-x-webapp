// Check OAuth configuration status
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const response = await fetch('/api/demo-status');
    const { oauthConfigured, demoMode } = await response.json();
    
    if (demoMode) {
      // Show demo mode UI
      document.getElementById('demoNotice').style.display = 'block';
      document.getElementById('demoBtn').style.display = 'flex';
      
      // Modify login button for demo
      const loginBtn = document.getElementById('loginBtn');
      loginBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        await handleDemoLogin();
      });
      
      // Demo button handler
      document.getElementById('demoBtn').addEventListener('click', handleDemoLogin);
    }
  } catch (error) {
    console.error('Failed to check OAuth status:', error);
  }
});

async function handleDemoLogin() {
  try {
    const response = await fetch('/api/demo-login', { method: 'POST' });
    const result = await response.json();
    
    if (result.success) {
      window.location.href = '/podcast';
    }
  } catch (error) {
    console.error('Demo login failed:', error);
  }
}

// Add some interactivity to the blobs based on mouse movement
document.addEventListener('mousemove', (e) => {
  const blobs = document.querySelectorAll('.blob');
  const x = e.clientX / window.innerWidth;
  const y = e.clientY / window.innerHeight;
  
  blobs.forEach((blob, index) => {
    const speed = (index + 1) * 0.5;
    const offsetX = (x - 0.5) * speed * 30;
    const offsetY = (y - 0.5) * speed * 30;
    
    blob.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
  });
});


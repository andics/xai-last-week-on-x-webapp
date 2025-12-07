require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const TwitterStrategy = require('passport-twitter').Strategy;
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Passport serialization
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((obj, done) => {
  done(null, obj);
});

// Twitter OAuth Strategy
if (process.env.TWITTER_CONSUMER_KEY && process.env.TWITTER_CONSUMER_SECRET) {
  passport.use(new TwitterStrategy({
      consumerKey: process.env.TWITTER_CONSUMER_KEY,
      consumerSecret: process.env.TWITTER_CONSUMER_SECRET,
      callbackURL: process.env.CALLBACK_URL || 'http://localhost:3000/auth/twitter/callback'
    },
    (token, tokenSecret, profile, done) => {
      // Store tokens for later API calls
      const user = {
        id: profile.id,
        username: profile.username,
        displayName: profile.displayName,
        photos: profile.photos,
        token: token,
        tokenSecret: tokenSecret
      };
      return done(null, user);
    }
  ));
}

// Auth middleware
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/');
}

// Routes
app.get('/', (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect('/podcast');
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/podcast', ensureAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'podcast.html'));
});

// Auth routes
app.get('/auth/twitter', passport.authenticate('twitter'));

app.get('/auth/twitter/callback',
  passport.authenticate('twitter', { failureRedirect: '/?error=auth_failed' }),
  (req, res) => {
    res.redirect('/podcast');
  }
);

app.get('/auth/logout', (req, res) => {
  req.logout((err) => {
    if (err) console.error('Logout error:', err);
    res.redirect('/');
  });
});

// API Routes
app.get('/api/user', ensureAuthenticated, (req, res) => {
  res.json({
    username: req.user.username,
    displayName: req.user.displayName,
    profileImage: req.user.photos?.[0]?.value || null
  });
});

// ============================================
// PLACEHOLDER: Podcast Generation Functions
// ============================================

/**
 * PLACEHOLDER: Fetch user's timeline and generate podcast content
 * @param {string} twitterHandle - The user's Twitter handle
 * @returns {Promise<string>} - Synthesized text for the podcast
 */
async function generatePodcastContent(twitterHandle) {
  // TODO: Implement actual logic to:
  // 1. Fetch user's timeline from Twitter API
  // 2. Process tweets and generate summary
  // 3. Use AI to create podcast script
  
  console.log(`[PLACEHOLDER] Generating podcast for @${twitterHandle}`);
  
  // Simulated delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Placeholder response
  return `Welcome to Last Week on X! Here's what's been happening in the timeline of @${twitterHandle}. 
  
This week was filled with fascinating discussions and insights. Your timeline showed engagement with trending topics around technology, entertainment, and current events.

Several threads caught our attention, with conversations spanning from industry news to personal milestones shared by people you follow.

That's your weekly roundup! Stay tuned for more updates next week.`;
}

/**
 * PLACEHOLDER: Convert text to speech audio
 * @param {string} text - The text to synthesize
 * @returns {Promise<Buffer>} - Audio buffer
 */
async function synthesizeSpeech(text) {
  // TODO: Implement actual TTS using:
  // - OpenAI TTS API
  // - ElevenLabs
  // - Google Cloud TTS
  // - AWS Polly
  
  console.log(`[PLACEHOLDER] Synthesizing speech for ${text.length} characters`);
  
  // Return null to indicate using browser TTS fallback
  return null;
}

// Podcast generation endpoint
app.post('/api/generate-podcast', ensureAuthenticated, async (req, res) => {
  try {
    const twitterHandle = req.user.username;
    
    // Generate podcast content
    const podcastText = await generatePodcastContent(twitterHandle);
    
    // Try to synthesize speech (placeholder returns null)
    const audioBuffer = await synthesizeSpeech(podcastText);
    
    res.json({
      success: true,
      text: podcastText,
      audio: audioBuffer ? audioBuffer.toString('base64') : null,
      useBrowserTTS: audioBuffer === null
    });
  } catch (error) {
    console.error('Podcast generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate podcast'
    });
  }
});

// Demo mode endpoint (when Twitter OAuth is not configured)
app.post('/api/demo-login', (req, res) => {
  req.session.demoUser = {
    username: 'demo_user',
    displayName: 'Demo User'
  };
  res.json({ success: true });
});

app.get('/api/demo-status', (req, res) => {
  const configured = !!(process.env.TWITTER_CONSUMER_KEY && process.env.TWITTER_CONSUMER_SECRET);
  res.json({ 
    oauthConfigured: configured,
    demoMode: !configured
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🎙️  Last Week on X is running at http://localhost:${PORT}`);
  
  if (!process.env.TWITTER_CONSUMER_KEY || !process.env.TWITTER_CONSUMER_SECRET) {
    console.log('\n⚠️  Twitter OAuth not configured. Running in demo mode.');
    console.log('   Set TWITTER_CONSUMER_KEY and TWITTER_CONSUMER_SECRET in .env to enable real auth.\n');
  }
});


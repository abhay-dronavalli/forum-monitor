import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import cron from 'node-cron';
import axios from 'axios';

const app = express();
const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017/forum-monitor';

app.use(cors());
app.use(express.json());

// MongoDB Schema
const postSchema = new mongoose.Schema({
  title: String,
  author: String,
  summary: String,
  severity: String,
  keywords: [String],
  timestamp: { type: Date, default: Date.now },
  isNew: { type: Boolean, default: true }
});

const Post = mongoose.model('Post', postSchema);

const configSchema = new mongoose.Schema({
  key: { type: String, unique: true },
  value: mongoose.Schema.Types.Mixed
});

const Config = mongoose.model('Config', configSchema);

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Fetch and analyze forum posts
async function fetchForumPosts() {
  try {
    console.log('Fetching forum posts...');
    
    const response = await axios.post('https://api.anthropic.com/v1/messages', {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      messages: [{
        role: 'user',
        content: 'Please visit https://tugbbs.com/forums/ and analyze all recent posts for technical issues. Look for posts about bugs, errors, problems, or technical difficulties. Return ONLY a valid JSON object with no markdown or backticks in this format: {"posts": [{"title": "post title", "author": "username", "summary": "2-3 sentence summary", "severity": "High/Medium/Low", "keywords": ["keyword1", "keyword2"]}]}. If no technical issues found, return {"posts": []}.'
      }]
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    let analysisText = '';
    if (response.data.content) {
      for (const block of response.data.content) {
        if (block.type === 'text') {
          analysisText += block.text;
        }
      }
    }

    let parsedPosts = { posts: [] };
    try {
      const cleanJson = analysisText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsedPosts = JSON.parse(cleanJson);
    } catch (e) {
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedPosts = JSON.parse(jsonMatch[0]);
      }
    }

    // Save new posts to database
    const existingTitles = new Set(
      (await Post.find({}).select('title')).map(p => p.title)
    );

    for (const post of parsedPosts.posts || []) {
      if (!existingTitles.has(post.title)) {
        await Post.create({
          ...post,
          isNew: true,
          timestamp: new Date()
        });
        console.log(`New issue detected: ${post.title}`);
      }
    }

    // Update last check time
    await Config.findOneAndUpdate(
      { key: 'lastCheck' },
      { value: new Date() },
      { upsert: true }
    );

  } catch (error) {
    console.error('Error fetching forum posts:', error.message);
  }
}

// API Routes
app.get('/api/posts', async (req, res) => {
  try {
    const posts = await Post.find().sort({ timestamp: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/config', async (req, res) => {
  try {
    const config = await Config.findOne({ key: 'monitoring' });
    const lastCheck = await Config.findOne({ key: 'lastCheck' });
    
    res.json({
      isMonitoring: config?.value?.enabled || false,
      checkInterval: config?.value?.interval || 5,
      lastCheck: lastCheck?.value || null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/config', async (req, res) => {
  try {
    const { isMonitoring, checkInterval } = req.body;
    
    await Config.findOneAndUpdate(
      { key: 'monitoring' },
      { value: { enabled: isMonitoring, interval: checkInterval } },
      { upsert: true }
    );

    if (isMonitoring) {
      setupCronJob(checkInterval);
    } else {
      if (global.cronJob) {
        global.cronJob.stop();
      }
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/check-now', async (req, res) => {
  try {
    await fetchForumPosts();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/posts', async (req, res) => {
  try {
    await Post.deleteMany({});
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/posts/:id/mark-read', async (req, res) => {
  try {
    await Post.findByIdAndUpdate(req.params.id, { isNew: false });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Setup cron job
function setupCronJob(interval) {
  if (global.cronJob) {
    global.cronJob.stop();
  }

  const cronExpression = `*/${interval} * * * *`;
  global.cronJob = cron.schedule(cronExpression, fetchForumPosts);
  console.log(`Cron job scheduled: every ${interval} minutes`);
}

// Initialize monitoring on startup
async function initialize() {
  const config = await Config.findOne({ key: 'monitoring' });
  if (config?.value?.enabled) {
    setupCronJob(config.value.interval);
  }
}

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
  initialize();
});
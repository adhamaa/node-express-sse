import express, { Request, Response } from 'express';
import cors from 'cors';
import { db, messages, Message } from './db';
import { eq } from 'drizzle-orm';

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Store active SSE clients
const clients: Response[] = [];

// REST API: Get all messages
app.get('/messages', async (req: Request, res: Response) => {
  try {
    const allMessages = await db.select().from(messages).all();
    res.json(allMessages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// REST API: Post a new message
app.post('/messages', async (req: Request, res: Response) => {
  const { content } = req.body;
  if (!content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Content is required and must be a string' });
  }

  const message = {
    content,
    timestamp: new Date().toISOString(),
  };

  try {
    const [inserted] = await db.insert(messages).values(message).returning();
    // Broadcast the new message to all SSE clients
    clients.forEach((client) =>
      client.write(`data: ${JSON.stringify(inserted)}\n\n`)
    );
    res.status(201).json(inserted);
  } catch (error) {
    console.error('Error posting message:', error);
    res.status(500).json({ error: 'Failed to save message' });
  }
});

// SSE Endpoint
app.get('/events', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Add client to the list
  clients.push(res);

  // Send existing messages to the new client
  try {
    const allMessages = await db.select().from(messages).all();
    allMessages.forEach((message) => {
      res.write(`data: ${JSON.stringify(message)}\n\n`);
    });
  } catch (error) {
    console.error('Error fetching initial messages for SSE:', error);
    res.write(`data: ${JSON.stringify({ error: 'Failed to fetch initial messages' })}\n\n`);
  }

  // Clean up on client disconnect
  req.on('close', () => {
    const index = clients.indexOf(res);
    if (index !== -1) {
      clients.splice(index, 1);
    }
    res.end();
  });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
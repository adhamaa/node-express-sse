import { drizzle } from 'drizzle-orm/better-sqlite3';
import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import Database from 'better-sqlite3';

// Define the messages table schema
export const messages = sqliteTable('messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  content: text('content').notNull(),
  timestamp: text('timestamp').notNull(),
});

// Initialize SQLite database
const sqlite = new Database('database.sqlite');

// Create the messages table if it doesn't exist
try {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      timestamp TEXT NOT NULL
    )
  `);
  console.log('Messages table created or already exists');
} catch (error) {
  console.error('Error creating messages table:', error);
}

// Initialize Drizzle ORM
export const db = drizzle(sqlite);

// TypeScript type for a message
export type Message = {
  id: number;
  content: string;
  timestamp: string;
};
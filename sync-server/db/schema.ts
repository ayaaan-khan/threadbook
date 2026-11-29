import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const authConfig=sqliteTable('auth_config',{
 profileId:text('profile_id').primaryKey(),salt:text('salt').notNull(),digest:text('digest').notNull(),authVersion:integer('auth_version').notNull().default(1),updatedAt:integer('updated_at').notNull()
});
export const sessions=sqliteTable('sessions',{
 tokenHash:text('token_hash').primaryKey(),profileId:text('profile_id').notNull(),authVersion:integer('auth_version').notNull(),expiresAt:integer('expires_at').notNull()
},t=>[index('sessions_expiry').on(t.expiresAt)]);
export const preferences=sqliteTable('preferences',{
 profileId:text('profile_id').primaryKey(),settingsJson:text('settings_json').notNull(),revision:integer('revision').notNull().default(0),updatedAt:integer('updated_at').notNull()
});
export const loginLimits=sqliteTable('login_limits',{
 key:text('key').primaryKey(),attempts:integer('attempts').notNull(),expiresAt:integer('expires_at').notNull()
},t=>[index('login_limits_expiry').on(t.expiresAt)]);

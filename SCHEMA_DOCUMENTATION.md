# 📊 TraceBack Database Schema Documentation

## Overview
This document describes the complete database schema for the TraceBack Lost & Found platform.

## 📋 Tables

### 1. `profiles`
Stores user profile information linked to Supabase Auth users.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, FK → auth.users(id) | User ID from auth |
| `name` | TEXT | NOT NULL | User's full name |
| `phone` | TEXT | NULL | User's phone number |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Profile creation time |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update time |

**Relationships:**
- One-to-Many with `items` (user can have many items)
- One-to-Many with `claims` (user can make many claims)

---

### 2. `items`
Stores lost and found items posted by users.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique item ID |
| `user_id` | UUID | FK → profiles(id), NOT NULL | Owner of the item |
| `type` | TEXT | CHECK ('lost' or 'found') | Item type |
| `title` | TEXT | NOT NULL | Item title |
| `description` | TEXT | NOT NULL | Detailed description |
| `category` | TEXT | NOT NULL | Item category |
| `photo_url` | TEXT | NULL | URL to item photo |
| `location` | TEXT | NOT NULL | Where item was lost/found |
| `date_event` | DATE | NOT NULL | Date item was lost/found |
| `status` | TEXT | DEFAULT 'active', CHECK | Item status |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation time |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update time |

**Status Values:**
- `active` - Item is still active (default)
- `returned` - Item has been returned to owner
- `closed` - Item listing is closed

**Relationships:**
- Many-to-One with `profiles` (item belongs to one user)
- One-to-Many with `claims` (item can have many claims)

---

### 3. `claims`
Stores claims made by users on items.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique claim ID |
| `item_id` | UUID | FK → items(id), NOT NULL | Item being claimed |
| `claimant_id` | UUID | FK → profiles(id), NOT NULL | User making the claim |
| `message` | TEXT | NOT NULL | Claim message |
| `status` | TEXT | DEFAULT 'pending', CHECK | Claim status |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation time |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Last update time |

**Status Values:**
- `pending` - Claim is pending review (default)
- `approved` - Claim has been approved
- `rejected` - Claim has been rejected

**Unique Constraint:**
- `(item_id, claimant_id)` - Prevents duplicate claims

**Relationships:**
- Many-to-One with `items` (claim belongs to one item)
- Many-to-One with `profiles` (claim made by one user)

---

## 🔒 Row Level Security (RLS)

All tables have RLS enabled for security.

### Profiles Policies
- ✅ **View**: Anyone can view profiles (for contact info)
- ✅ **Update**: Users can only update their own profile
- ✅ **Insert**: Users can only insert their own profile

### Items Policies
- ✅ **View**: Anyone can view active items, users can view their own items
- ✅ **Insert**: Users can only insert items for themselves
- ✅ **Update**: Users can only update their own items
- ✅ **Delete**: Users can only delete their own items

### Claims Policies
- ✅ **View**: Users can view claims on their items or their own claims
- ✅ **Insert**: Users can insert claims (as claimants)
- ✅ **Update**: Item owners can update claims on their items

---

## ⚙️ Triggers

### 1. Auto-Create Profile
**Trigger:** `on_auth_user_created`  
**When:** After INSERT on `auth.users`  
**Action:** Automatically creates a profile in `profiles` table using metadata from signup.

### 2. Auto-Update Timestamps
**Triggers:** `set_updated_at_profiles`, `set_updated_at_items`, `set_updated_at_claims`  
**When:** Before UPDATE on respective tables  
**Action:** Automatically updates `updated_at` timestamp.

---

## 📈 Indexes

### Performance Indexes

**Profiles:**
- `idx_profiles_created_at` - For sorting by creation date

**Items:**
- `idx_items_user_id` - For user's items queries
- `idx_items_status` - For filtering by status
- `idx_items_type` - For filtering by type (lost/found)
- `idx_items_category` - For filtering by category
- `idx_items_location` - For location-based searches
- `idx_items_date_event` - For date filtering
- `idx_items_created_at` - For sorting
- `idx_items_status_type` - Composite for common queries
- `idx_items_user_status` - Composite for user dashboard

**Claims:**
- `idx_claims_item_id` - For item's claims
- `idx_claims_claimant_id` - For user's claims
- `idx_claims_status` - For filtering by status
- `idx_claims_created_at` - For sorting
- `idx_claims_item_status` - Composite for common queries

---

## 🔧 Helper Functions

### `get_user_item_count(user_uuid UUID)`
Returns the total number of items posted by a user.

### `get_active_items_count()`
Returns the total number of active items in the system.

---

## 📦 Storage

### Bucket: `item-images`
- **Type:** Public
- **Purpose:** Store item photos
- **Structure:** `{user_id}/{timestamp}.{ext}`

**Storage Policies:**
- ✅ Anyone can view images
- ✅ Authenticated users can upload images
- ✅ Users can update/delete their own images

---

## 🔄 Data Flow

### User Registration
1. User signs up via Supabase Auth
2. Trigger `on_auth_user_created` fires
3. Profile automatically created in `profiles` table
4. User can now post items

### Posting an Item
1. User creates item in `items` table
2. If photo uploaded, stored in `item-images` bucket
3. Photo URL saved in `items.photo_url`
4. Item visible to all users (if status = 'active')

### Making a Claim
1. User creates claim in `claims` table
2. Claim linked to item and claimant
3. Item owner can view and update claim status
4. Unique constraint prevents duplicate claims

---

## 🚀 Setup Instructions

1. **Run Schema:**
   ```sql
   -- Copy and paste supabase-schema.sql into Supabase SQL Editor
   -- Click "Run" to execute
   ```

2. **Create Storage Bucket:**
   - Go to Storage in Supabase Dashboard
   - Create bucket: `item-images`
   - Make it **Public**
   - Run `storage-policies.sql`

3. **Verify Setup:**
   - Check tables exist in Database → Tables
   - Check RLS is enabled
   - Check triggers exist
   - Test registration

---

## 📝 Notes

- All timestamps use `TIMESTAMP WITH TIME ZONE` for timezone awareness
- Foreign keys use `ON DELETE CASCADE` for data integrity
- RLS policies ensure users can only access their own data
- Triggers handle automatic operations (profile creation, timestamps)
- Indexes optimize common query patterns

---

**Schema Version:** 1.0  
**Last Updated:** 2025


/**
 * Example: Migrating from Manual Supabase Types to Generated Types
 *
 * Context: Social app with friendships, messages, and user profiles
 * Problem: Manual types drift from database schema
 * Solution: Use Supabase CLI to generate types from live database
 */

// ============================================================================
// BEFORE: Manual Types (Prone to Drift)
// ============================================================================

type ManualProfile = {
  id: string
  username: string
  email: string
  avatar_url: string | null
  bio: string | null
  created_at: string
}

type ManualFriendship = {
  id: string
  user_id: string       // ❌ Wrong! Actual DB has user_id_1 and user_id_2
  friend_id: string     // ❌ Wrong!
  status: string        // ❌ Should be enum!
  created_at: string
}

type ManualMessage = {
  id: string
  sender_id: string
  recipient_id: string
  content: string
  read: boolean         // ❌ Wrong! DB uses 'read_at' timestamp
  created_at: string
}

// ❌ Manual queries with no type safety
async function getFriendships(userId: string) {
  const { data } = await supabase
    .from('friendships')
    .select('*')
    .eq('user_id', userId)  // Runtime error! Column doesn't exist

  return data as ManualFriendship[]
}

// ============================================================================
// STEP 1: Generate Types from Database
// ============================================================================

/**
 * Run this command to generate types:
 *
 * npx supabase gen types typescript \
 *   --project-id your-project-id \
 *   > types/database.generated.ts
 *
 * Add to package.json:
 * {
 *   "scripts": {
 *     "db:types": "supabase gen types typescript --project-id your-id > types/database.generated.ts"
 *   }
 * }
 */

// ============================================================================
// AFTER: Generated Types
// ============================================================================

// types/database.generated.ts (auto-generated)
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          email: string
          avatar_url: string | null
          bio: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          username: string
          email: string
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          email?: string
          avatar_url?: string | null
          bio?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          id: string
          user_id_1: string      // ✅ Correct column name!
          user_id_2: string      // ✅ Correct column name!
          status: 'pending' | 'accepted' | 'blocked'  // ✅ Correct enum!
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id_1: string
          user_id_2: string
          status: 'pending' | 'accepted' | 'blocked'
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id_1?: string
          user_id_2?: string
          status?: 'pending' | 'accepted' | 'blocked'
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'friendships_user_id_1_fkey'
            columns: ['user_id_1']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'friendships_user_id_2_fkey'
            columns: ['user_id_2']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      messages: {
        Row: {
          id: string
          sender_id: string
          recipient_id: string
          content: string
          read_at: string | null  // ✅ Correct! Uses timestamp, not boolean
          created_at: string
        }
        Insert: {
          id?: string
          sender_id: string
          recipient_id: string
          content: string
          read_at?: string | null
          created_at?: string
        }
        Update: {
          content?: string
          read_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'messages_sender_id_fkey'
            columns: ['sender_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'messages_recipient_id_fkey'
            columns: ['recipient_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}

// ============================================================================
// STEP 2: Create Type Helpers
// ============================================================================

// types/database.ts
import { Database } from './database.generated'

// Table helpers
export type Tables = Database['public']['Tables']
export type Profile = Tables['profiles']['Row']
export type ProfileInsert = Tables['profiles']['Insert']
export type ProfileUpdate = Tables['profiles']['Update']

export type Friendship = Tables['friendships']['Row']
export type FriendshipInsert = Tables['friendships']['Insert']
export type FriendshipUpdate = Tables['friendships']['Update']

export type Message = Tables['messages']['Row']
export type MessageInsert = Tables['messages']['Insert']
export type MessageUpdate = Tables['messages']['Update']

// Enum helpers
export type FriendshipStatus = Friendship['status']

// ============================================================================
// STEP 3: Create Type-Safe Client
// ============================================================================

// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.generated'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)

// ============================================================================
// STEP 4: Migrate Queries to Use Generated Types
// ============================================================================

// lib/friendships.ts
import { supabase } from './supabase'
import type { Friendship, FriendshipInsert, FriendshipStatus } from '@/types/database'

// ✅ Type-safe query with correct column names
export async function getFriendships(userId: string) {
  const { data, error } = await supabase
    .from('friendships')
    .select('*')
    .or(`user_id_1.eq.${userId},user_id_2.eq.${userId}`)  // ✅ Correct columns!

  if (error) throw error

  // Type is automatically inferred as Friendship[] | null
  return data
}

// ✅ Type-safe insert
export async function createFriendship(
  userId1: string,
  userId2: string
): Promise<Friendship> {
  const insert: FriendshipInsert = {
    user_id_1: userId1,
    user_id_2: userId2,
    status: 'pending'
  }

  const { data, error } = await supabase
    .from('friendships')
    .insert(insert)
    .select()
    .single()

  if (error) throw error
  return data
}

// ✅ Type-safe update
export async function updateFriendshipStatus(
  friendshipId: string,
  status: FriendshipStatus
): Promise<Friendship> {
  const { data, error } = await supabase
    .from('friendships')
    .update({ status })  // TypeScript knows valid values!
    .eq('id', friendshipId)
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================================================
// STEP 5: Add Runtime Validation with Zod
// ============================================================================

// lib/validations/friendship.ts
import { z } from 'zod'
import type { FriendshipStatus } from '@/types/database'

export const FriendshipStatusSchema = z.enum(['pending', 'accepted', 'blocked'])

export const CreateFriendshipSchema = z.object({
  user_id_1: z.string().uuid(),
  user_id_2: z.string().uuid(),
  status: FriendshipStatusSchema.default('pending')
})

// Use in API routes
export async function createFriendshipAPI(request: Request) {
  const body = await request.json()

  // ✅ Runtime validation
  const validated = CreateFriendshipSchema.parse(body)

  const friendship = await createFriendship(
    validated.user_id_1,
    validated.user_id_2
  )

  return Response.json(friendship)
}

// ============================================================================
// STEP 6: Create Migration Adapter (Temporary)
// ============================================================================

/**
 * Use adapters to support legacy code during migration.
 * Remove these once all code is migrated!
 */

// lib/adapters/friendship.ts
import type { Friendship } from '@/types/database'

// Legacy type that old code expects
type LegacyFriendship = {
  id: string
  user_id: string
  friend_id: string
  status: string
  created_at: string
}

export function adaptFriendshipToLegacy(
  friendship: Friendship,
  currentUserId: string
): LegacyFriendship {
  // Determine which user is the "friend"
  const friendId = friendship.user_id_1 === currentUserId
    ? friendship.user_id_2
    : friendship.user_id_1

  return {
    id: friendship.id,
    user_id: currentUserId,
    friend_id: friendId,
    status: friendship.status,
    created_at: friendship.created_at
  }
}

// Use in legacy code
export async function getLegacyFriendships(userId: string): Promise<LegacyFriendship[]> {
  const friendships = await getFriendships(userId)
  return friendships?.map(f => adaptFriendshipToLegacy(f, userId)) ?? []
}

// ============================================================================
// RESULT: Benefits of This Approach
// ============================================================================

/**
 * ✅ Type Safety:
 *    - TypeScript errors at compile time for wrong column names
 *    - Autocomplete for valid enum values
 *    - Correct types for inserts, updates, and queries
 *
 * ✅ No Schema Drift:
 *    - Types are generated from actual database
 *    - Run `npm run db:types` after schema changes
 *    - Always in sync with reality
 *
 * ✅ Better DX:
 *    - IDE autocomplete knows your exact schema
 *    - Refactoring is safe (rename detection)
 *    - Fewer runtime errors
 *
 * ✅ Incremental Migration:
 *    - Use adapters to support legacy code
 *    - Migrate module by module
 *    - Remove adapters when done
 */

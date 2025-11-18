/**
 * Example: Migrating to Prisma for Type-Safe Database Access
 *
 * Context: Existing Supabase project with manual SQL migrations
 * Goal: Add Prisma for better type safety and query building
 * Note: You can use Prisma alongside Supabase!
 */

// ============================================================================
// STEP 1: Install Prisma
// ============================================================================

/**
 * npm install prisma @prisma/client
 * npx prisma init
 */

// ============================================================================
// STEP 2: Define Schema (prisma/schema.prisma)
// ============================================================================

/**
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// Map to existing Supabase tables
model Profile {
  id        String   @id @default(uuid())
  username  String   @unique
  email     String   @unique
  avatarUrl String?  @map("avatar_url")
  bio       String?
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  // Relations
  sentFriendships     Friendship[] @relation("User1Friendships")
  receivedFriendships Friendship[] @relation("User2Friendships")
  sentMessages        Message[]    @relation("SentMessages")
  receivedMessages    Message[]    @relation("ReceivedMessages")

  @@map("profiles")
}

model Friendship {
  id        String           @id @default(uuid())
  userId1   String           @map("user_id_1")
  userId2   String           @map("user_id_2")
  status    FriendshipStatus
  createdAt DateTime         @default(now()) @map("created_at")
  updatedAt DateTime         @updatedAt @map("updated_at")

  // Relations
  user1 Profile @relation("User1Friendships", fields: [userId1], references: [id], onDelete: Cascade)
  user2 Profile @relation("User2Friendships", fields: [userId2], references: [id], onDelete: Cascade)

  @@unique([userId1, userId2])
  @@map("friendships")
}

model Message {
  id          String    @id @default(uuid())
  senderId    String    @map("sender_id")
  recipientId String    @map("recipient_id")
  content     String
  readAt      DateTime? @map("read_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  // Relations
  sender    Profile @relation("SentMessages", fields: [senderId], references: [id], onDelete: Cascade)
  recipient Profile @relation("ReceivedMessages", fields: [recipientId], references: [id], onDelete: Cascade)

  @@map("messages")
}

enum FriendshipStatus {
  pending
  accepted
  blocked
}
*/

// ============================================================================
// STEP 3: Generate Prisma Client
// ============================================================================

/**
 * npx prisma generate
 *
 * Add to package.json:
 * {
 *   "scripts": {
 *     "db:generate": "prisma generate",
 *     "db:push": "prisma db push",
 *     "db:pull": "prisma db pull"
 *   }
 * }
 */

// ============================================================================
// STEP 4: Create Prisma Client Instance
// ============================================================================

// lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

// ============================================================================
// BEFORE: Manual Supabase Queries
// ============================================================================

import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// ❌ No type safety for complex queries
async function getUserWithFriends(userId: string) {
  // First query: get friendships
  const { data: friendships } = await supabase
    .from('friendships')
    .select('*')
    .or(`user_id_1.eq.${userId},user_id_2.eq.${userId}`)

  // Second query: get friend profiles (manual join logic!)
  const friendIds = friendships?.map(f =>
    f.user_id_1 === userId ? f.user_id_2 : f.user_id_1
  ) ?? []

  const { data: friends } = await supabase
    .from('profiles')
    .select('*')
    .in('id', friendIds)

  // Manual data assembly
  return {
    userId,
    friends: friends ?? []
  }
}

// ❌ Complex pagination requires manual logic
async function getMessagesPaginated(userId: string, page: number, limit: number) {
  const offset = (page - 1) * limit

  const { data: messages } = await supabase
    .from('messages')
    .select('*, sender:profiles!sender_id(*), recipient:profiles!recipient_id(*)')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  // Need separate query for total count
  const { count } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)

  return {
    messages: messages ?? [],
    total: count ?? 0,
    page,
    totalPages: Math.ceil((count ?? 0) / limit)
  }
}

// ============================================================================
// AFTER: Type-Safe Prisma Queries
// ============================================================================

import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

// ✅ Type-safe query with automatic joins
async function getUserWithFriendsPrisma(userId: string) {
  const user = await prisma.profile.findUnique({
    where: { id: userId },
    include: {
      sentFriendships: {
        where: { status: 'accepted' },
        include: {
          user2: true  // ✅ Automatic join!
        }
      },
      receivedFriendships: {
        where: { status: 'accepted' },
        include: {
          user1: true  // ✅ Automatic join!
        }
      }
    }
  })

  if (!user) return null

  // Combine friends from both directions
  const friends = [
    ...user.sentFriendships.map(f => f.user2),
    ...user.receivedFriendships.map(f => f.user1)
  ]

  return {
    userId: user.id,
    friends
  }
  // Return type is fully inferred!
}

// ✅ Built-in pagination support
async function getMessagesPaginatedPrisma(userId: string, page: number, limit: number) {
  const skip = (page - 1) * limit

  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId },
          { recipientId: userId }
        ]
      },
      include: {
        sender: true,      // ✅ Automatic join!
        recipient: true    // ✅ Automatic join!
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip,
      take: limit
    }),
    prisma.message.count({
      where: {
        OR: [
          { senderId: userId },
          { recipientId: userId }
        ]
      }
    })
  ])

  return {
    messages,  // ✅ Fully typed with relations!
    total,
    page,
    totalPages: Math.ceil(total / limit)
  }
}

// ============================================================================
// Advanced: Type-Safe Dynamic Queries
// ============================================================================

// Create reusable query fragments
const profileWithStats = Prisma.validator<Prisma.ProfileDefaultArgs>()({
  include: {
    _count: {
      select: {
        sentFriendships: true,
        receivedFriendships: true,
        sentMessages: true,
        receivedMessages: true
      }
    }
  }
})

type ProfileWithStats = Prisma.ProfileGetPayload<typeof profileWithStats>

// ✅ Type-safe function using validated fragment
async function getProfileWithStats(userId: string): Promise<ProfileWithStats | null> {
  return await prisma.profile.findUnique({
    where: { id: userId },
    ...profileWithStats
  })
}

// ============================================================================
// Advanced: Transactions
// ============================================================================

// ✅ Type-safe transaction with rollback
async function createFriendshipRequest(userId1: string, userId2: string) {
  return await prisma.$transaction(async (tx) => {
    // Check if friendship already exists
    const existing = await tx.friendship.findFirst({
      where: {
        OR: [
          { userId1, userId2 },
          { userId1: userId2, userId2: userId1 }
        ]
      }
    })

    if (existing) {
      throw new Error('Friendship already exists')
    }

    // Create friendship
    const friendship = await tx.friendship.create({
      data: {
        userId1,
        userId2,
        status: 'pending'
      },
      include: {
        user1: true,
        user2: true
      }
    })

    // Create notification message
    await tx.message.create({
      data: {
        senderId: userId1,
        recipientId: userId2,
        content: 'Sent you a friend request'
      }
    })

    return friendship
  })
  // ✅ If any step fails, entire transaction rolls back!
}

// ============================================================================
// Advanced: Raw Queries with Type Safety
// ============================================================================

// For complex queries Prisma can't express
async function getTopFriendsByMessages(userId: string, limit: number = 10) {
  const result = await prisma.$queryRaw<Array<{
    friend_id: string
    username: string
    message_count: bigint
  }>>`
    SELECT
      CASE
        WHEN f.user_id_1 = ${userId} THEN f.user_id_2
        ELSE f.user_id_1
      END as friend_id,
      p.username,
      COUNT(m.id) as message_count
    FROM friendships f
    JOIN profiles p ON p.id = CASE
      WHEN f.user_id_1 = ${userId} THEN f.user_id_2
      ELSE f.user_id_1
    END
    LEFT JOIN messages m ON (
      (m.sender_id = ${userId} AND m.recipient_id = friend_id) OR
      (m.recipient_id = ${userId} AND m.sender_id = friend_id)
    )
    WHERE f.status = 'accepted'
      AND (f.user_id_1 = ${userId} OR f.user_id_2 = ${userId})
    GROUP BY friend_id, p.username
    ORDER BY message_count DESC
    LIMIT ${limit}
  `

  // Convert BigInt to Number for JSON serialization
  return result.map(row => ({
    ...row,
    message_count: Number(row.message_count)
  }))
}

// ============================================================================
// Using Prisma with Supabase Auth
// ============================================================================

// You can use Prisma for queries + Supabase for auth!

import { createClient } from '@supabase/supabase-js'
import { prisma } from '@/lib/prisma'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// ✅ Supabase for auth, Prisma for data
export async function getCurrentUser() {
  // Use Supabase for auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Use Prisma for type-safe profile query
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    include: {
      _count: {
        select: {
          sentFriendships: true,
          receivedFriendships: true
        }
      }
    }
  })

  return profile
}

// ============================================================================
// RESULT: Benefits of Prisma
// ============================================================================

/**
 * ✅ Type Safety:
 *    - Fully typed queries with autocomplete
 *    - Compile-time errors for invalid queries
 *    - Inferred return types
 *
 * ✅ Better DX:
 *    - No need to write SQL for common queries
 *    - Automatic joins with `include`
 *    - Built-in pagination, counting, etc.
 *
 * ✅ Performance:
 *    - Query optimization
 *    - Connection pooling
 *    - Efficient batch operations
 *
 * ✅ Flexibility:
 *    - Works alongside Supabase
 *    - Can use raw SQL when needed
 *    - Supports transactions
 *
 * ✅ Migrations:
 *    - Can introspect existing database
 *    - Generate migrations from schema
 *    - Version control for schema changes
 */

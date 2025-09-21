import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from './useCurrentUser';
import { useState, useCallback } from 'react';

interface DiscoveryResult {
  pubkey: string;
  score: number; // Number of mutual connections
  mutualConnections: string[]; // Array of pubkeys who follow this person
  connectionsByLevel: Record<number, string[]>; // Connections broken down by level
}

interface DiscoveryProgress {
  currentLevel: number;
  totalLevels: number;
  profilesAtLevel: number;
  totalProfilesProcessed: number;
  discoveredSoFar: number;
  status: string;
}

export function useNetworkDiscovery(depth: number = 3, limit: number = 200) {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const [progress, setProgress] = useState<DiscoveryProgress | null>(null);

  const queryResult = useQuery({
    queryKey: ['network-discovery', user?.pubkey, depth, limit],
    queryFn: async (c) => {
      if (!user?.pubkey) {
        throw new Error('User must be logged in');
      }

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(30000)]);

      // Reset progress
      setProgress({
        currentLevel: 0,
        totalLevels: depth,
        profilesAtLevel: 0,
        totalProfilesProcessed: 0,
        discoveredSoFar: 0,
        status: 'Getting your follow list...'
      });

      const myFollowEvents = await nostr.query([{
        kinds: [3],
        authors: [user.pubkey],
        limit: 1
      }], { signal });

      if (myFollowEvents.length === 0) {
        return []; // User has no follow list
      }

      // Extract pubkeys from my follow list
      const myFollows = new Set(
        myFollowEvents[0].tags
          .filter(tag => tag[0] === 'p' && tag[1])
          .map(tag => tag[1])
      );

      if (myFollows.size === 0) {
        return [];
      }

      // Track all discovered pubkeys and their connection counts by level
      const discoveredPubkeys = new Map<string, Map<number, Set<string>>>(); // pubkey -> level -> Set of people who follow them
      let currentLevelPeople = new Set(myFollows); // People whose follow lists we're examining
      let totalProfilesProcessed = 0;

      // Process each depth level
      for (let level = 1; level <= depth; level++) {
        if (currentLevelPeople.size === 0) break;

        setProgress({
          currentLevel: level,
          totalLevels: depth,
          profilesAtLevel: currentLevelPeople.size,
          totalProfilesProcessed,
          discoveredSoFar: discoveredPubkeys.size,
          status: `Analyzing level ${level}: ${currentLevelPeople.size} profiles...`
        });

        // Get follow lists for all people at current level
        const followEvents = await nostr.query([{
          kinds: [3],
          authors: Array.from(currentLevelPeople),
          limit: currentLevelPeople.size * 2 // Allow for some duplicates/multiple events per author
        }], { signal });

        console.log(`Level ${level}: Querying ${currentLevelPeople.size} people...`);
        console.log(`Level ${level} sample people:`, Array.from(currentLevelPeople).slice(0, 3).map(p => p.slice(0, 8)));

        console.log(`Level ${level}: Got ${followEvents.length} follow events`);

        // Keep only the latest event per author
        const latestEvents = new Map<string, typeof followEvents[0]>();
        for (const event of followEvents) {
          const existing = latestEvents.get(event.pubkey);
          if (!existing || event.created_at > existing.created_at) {
            latestEvents.set(event.pubkey, event);
          }
        }

        const nextLevelPeople = new Set<string>(); // People to examine in the next level
        totalProfilesProcessed += latestEvents.size;

        // Process each follow list
        for (const [author, event] of latestEvents) {
          const follows = event.tags
            .filter(tag => tag[0] === 'p' && tag[1])
            .map(tag => tag[1]);

          for (const followedPubkey of follows) {
            // Skip if this is my own pubkey
            if (followedPubkey === user.pubkey) continue;

            // Always add to next level for exploration (even if we follow them or discovered them before)
            if (level < depth && !nextLevelPeople.has(followedPubkey)) {
              nextLevelPeople.add(followedPubkey);
            }

            // Only track as "discovered" if we don't already follow them
            if (myFollows.has(followedPubkey)) continue;

            // Track this as a discovered person (someone I don't follow but others in my network do)
            if (!discoveredPubkeys.has(followedPubkey)) {
              discoveredPubkeys.set(followedPubkey, new Map());
            }

            const personLevels = discoveredPubkeys.get(followedPubkey)!;
            if (!personLevels.has(level)) {
              personLevels.set(level, new Set());
            }

            // Record that 'author' (at current level) follows this discovered person
            personLevels.get(level)!.add(author);

            // Debug logging
            if (discoveredPubkeys.size < 10) {
              console.log(`Level ${level}: ${author.slice(0,8)} follows ${followedPubkey.slice(0,8)}`);
            }
          }
        }

        currentLevelPeople = nextLevelPeople;
        console.log(`End of level ${level}: Found ${nextLevelPeople.size} people for level ${level + 1}`);
        if (nextLevelPeople.size > 0) {
          console.log(`Level ${level + 1} preview:`, Array.from(nextLevelPeople).slice(0, 3).map(p => p.slice(0, 8)));
        }
      }

      setProgress({
        currentLevel: depth,
        totalLevels: depth,
        profilesAtLevel: 0,
        totalProfilesProcessed,
        discoveredSoFar: discoveredPubkeys.size,
        status: 'Finalizing results...'
      });

      // Convert to results array and sort by score
      const results: DiscoveryResult[] = Array.from(discoveredPubkeys.entries())
        .filter(([pubkey]) => !myFollows.has(pubkey)) // Double-check we don't follow them
        .map(([pubkey, levelMap]) => {
          const connectionsByLevel: Record<number, string[]> = {};
          const allConnections = new Set<string>();

          for (const [level, connections] of levelMap) {
            connectionsByLevel[level] = Array.from(connections);
            connections.forEach(conn => allConnections.add(conn));
          }

          return {
            pubkey,
            score: allConnections.size,
            mutualConnections: Array.from(allConnections),
            connectionsByLevel
          };
        })
        .sort((a, b) => b.score - a.score) // Sort by highest score first
        .slice(0, limit); // Apply limit

      // Debug logging for first few results
      console.log('Discovery results sample:', results.slice(0, 5).map(r => ({
        pubkey: r.pubkey.slice(0, 8),
        score: r.score,
        levels: Object.keys(r.connectionsByLevel).map(l => `L${l}:${r.connectionsByLevel[parseInt(l)].length}`)
      })));

      // Count level distribution
      const levelCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
      results.forEach(r => {
        Object.keys(r.connectionsByLevel).forEach(level => {
          levelCounts[parseInt(level) as keyof typeof levelCounts]++;
        });
      });
      console.log('Level distribution:', levelCounts);

      return results;
    },
    enabled: !!user?.pubkey,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });

  return {
    ...queryResult,
    progress
  };
}
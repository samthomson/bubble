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

      // Step 1: Get my follow list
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

      console.log(`Starting discovery: You follow ${myFollows.size} people`);

      // Track discovered people and WHO follows them (by level)
      const discoveredPeople = new Map<string, Map<number, Set<string>>>();

      // Track what level each person is at
      const levelMap = new Map<string, number>();

      // Your direct follows are at level 1
      myFollows.forEach(pubkey => levelMap.set(pubkey, 1));

      let totalProfilesProcessed = 0;

      // Process each level
      for (let currentLevel = 1; currentLevel <= depth; currentLevel++) {
        // Get all people at this level
        let peopleAtThisLevel = Array.from(levelMap.entries())
          .filter(([_, level]) => level === currentLevel)
          .map(([pubkey]) => pubkey);

        if (peopleAtThisLevel.length === 0) {
          console.log(`No people at level ${currentLevel}, stopping`);
          break;
        }

        // Limit to prevent overwhelming the relay at deeper levels
        if (currentLevel > 1 && peopleAtThisLevel.length > 1000) {
          console.log(`Limiting level ${currentLevel} exploration to 1000 people (from ${peopleAtThisLevel.length})`);
          // Sort by some criteria and take top 1000 - for now just take first 1000
          peopleAtThisLevel = peopleAtThisLevel.slice(0, 1000);
        }

        setProgress({
          currentLevel,
          totalLevels: depth,
          profilesAtLevel: peopleAtThisLevel.length,
          totalProfilesProcessed,
          discoveredSoFar: discoveredPeople.size,
          status: `Level ${currentLevel}: Analyzing ${peopleAtThisLevel.length} people...`
        });

        console.log(`Level ${currentLevel}: Examining ${peopleAtThisLevel.length} people`);
        console.log(`Level ${currentLevel} sample:`, peopleAtThisLevel.slice(0, 3).map(p => p.slice(0, 8)));

        // Get their follow lists - try multiple relays for better coverage
        const followEvents = await nostr.query([{
          kinds: [3],
          authors: peopleAtThisLevel,
          limit: peopleAtThisLevel.length * 2
        }], { signal });

        // If we get very few results, it might be a relay issue
        if (followEvents.length < peopleAtThisLevel.length * 0.1) {
          console.log(`⚠️ Low follow list coverage: ${followEvents.length}/${peopleAtThisLevel.length} (${Math.round(followEvents.length/peopleAtThisLevel.length*100)}%)`);
          console.log('This relay may not have follow lists for discovered users. Try switching relays.');
        }

        console.log(`Level ${currentLevel}: Got ${followEvents.length} follow list events`);

        // Get latest follow list per person
        const latestFollowLists = new Map();
        followEvents.forEach(event => {
          const existing = latestFollowLists.get(event.pubkey);
          if (!existing || event.created_at > existing.created_at) {
            latestFollowLists.set(event.pubkey, event);
          }
        });

        totalProfilesProcessed += latestFollowLists.size;

        // Process each follow list
        for (const [authorPubkey, followEvent] of latestFollowLists) {
          const authorLevel = levelMap.get(authorPubkey) || currentLevel;

          const follows = followEvent.tags
            .filter(tag => tag[0] === 'p' && tag[1])
            .map(tag => tag[1]);

          for (const followedPubkey of follows) {
            // Skip self
            if (followedPubkey === user.pubkey) continue;

            const nextLevel = authorLevel + 1;

            // Track this person's level (closest to you wins)
            if (!levelMap.has(followedPubkey) || levelMap.get(followedPubkey)! > nextLevel) {
              levelMap.set(followedPubkey, nextLevel);
            }

            // Only discover people we don't already follow
            if (myFollows.has(followedPubkey)) continue;

            // Track this discovery
            if (!discoveredPeople.has(followedPubkey)) {
              discoveredPeople.set(followedPubkey, new Map());
            }

            const levelConnections = discoveredPeople.get(followedPubkey)!;
            if (!levelConnections.has(authorLevel)) {
              levelConnections.set(authorLevel, new Set());
            }

            levelConnections.get(authorLevel)!.add(authorPubkey);

            // Debug logging
            if (discoveredPeople.size <= 5) {
              console.log(`Discovery: Level ${authorLevel} person ${authorPubkey.slice(0, 8)} follows ${followedPubkey.slice(0, 8)}`);
            }
          }
        }

        console.log(`End level ${currentLevel}: Discovered ${discoveredPeople.size} total people so far`);
      }

      setProgress({
        currentLevel: depth,
        totalLevels: depth,
        profilesAtLevel: 0,
        totalProfilesProcessed,
        discoveredSoFar: discoveredPeople.size,
        status: 'Finalizing results...'
      });

      // Convert to results
      const results: DiscoveryResult[] = Array.from(discoveredPeople.entries())
        .filter(([pubkey]) => !myFollows.has(pubkey)) // Double-check filtering
        .map(([pubkey, levelConnections]) => {
          const connectionsByLevel: Record<number, string[]> = {};
          const allConnections = new Set<string>();

          for (const [level, connections] of levelConnections) {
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
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      // Debug final results
      console.log('Final results sample:', results.slice(0, 5).map(r => ({
        pubkey: r.pubkey.slice(0, 8),
        score: r.score,
        levels: Object.entries(r.connectionsByLevel).map(([level, conns]) => `L${level}:${conns.length}`)
      })));

      const levelStats = { 1: 0, 2: 0, 3: 0, 4: 0 };
      results.forEach(r => {
        Object.keys(r.connectionsByLevel).forEach(level => {
          const l = parseInt(level);
          if (l >= 1 && l <= 4) levelStats[l as keyof typeof levelStats]++;
        });
      });
      console.log('Level distribution:', levelStats);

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
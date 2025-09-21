import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from './useCurrentUser';

interface DiscoveryResult {
  pubkey: string;
  score: number; // Number of mutual connections
  mutualConnections: string[]; // Array of pubkeys who follow this person
}

export function useNetworkDiscovery(depth: number = 3) {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();

  return useQuery({
    queryKey: ['network-discovery', user?.pubkey, depth],
    queryFn: async (c) => {
      if (!user?.pubkey) {
        throw new Error('User must be logged in');
      }

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(30000)]);
      
      // Step 1: Get my follow list
      console.log('Step 1: Getting your follow list...');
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

      console.log(`Found ${myFollows.size} people you follow`);

      if (myFollows.size === 0) {
        return [];
      }

      // Track all discovered pubkeys and their connection counts
      const discoveredPubkeys = new Map<string, Set<string>>(); // pubkey -> Set of people who follow them
      let currentLevel = new Set(myFollows);

      // Process each depth level
      for (let level = 1; level <= depth; level++) {
        if (currentLevel.size === 0) break;

        console.log(`Step ${level + 1}: Getting follow lists for ${currentLevel.size} people at depth ${level}...`);

        // Get follow lists for all people at current level
        const followEvents = await nostr.query([{
          kinds: [3],
          authors: Array.from(currentLevel),
          limit: currentLevel.size * 2 // Allow for some duplicates/multiple events per author
        }], { signal });

        console.log(`Found ${followEvents.length} follow list events`);

        // Keep only the latest event per author
        const latestEvents = new Map<string, typeof followEvents[0]>();
        for (const event of followEvents) {
          const existing = latestEvents.get(event.pubkey);
          if (!existing || event.created_at > existing.created_at) {
            latestEvents.set(event.pubkey, event);
          }
        }

        const nextLevel = new Set<string>();

        // Process each follow list
        for (const [author, event] of latestEvents) {
          const follows = event.tags
            .filter(tag => tag[0] === 'p' && tag[1])
            .map(tag => tag[1]);

          for (const followedPubkey of follows) {
            // Skip if this is someone I already follow directly
            if (myFollows.has(followedPubkey)) continue;
            
            // Skip if this is my own pubkey
            if (followedPubkey === user.pubkey) continue;

            // Track who follows this person
            if (!discoveredPubkeys.has(followedPubkey)) {
              discoveredPubkeys.set(followedPubkey, new Set());
            }
            discoveredPubkeys.get(followedPubkey)!.add(author);

            // Add to next level if we haven't seen them before and haven't reached max depth
            if (level < depth && !myFollows.has(followedPubkey)) {
              nextLevel.add(followedPubkey);
            }
          }
        }

        currentLevel = nextLevel;
        console.log(`Found ${nextLevel.size} new people to explore at next level`);
      }

      // Convert to results array and sort by score
      const results: DiscoveryResult[] = Array.from(discoveredPubkeys.entries())
        .map(([pubkey, followers]) => ({
          pubkey,
          score: followers.size,
          mutualConnections: Array.from(followers)
        }))
        .sort((a, b) => b.score - a.score); // Sort by highest score first

      console.log(`Discovery complete! Found ${results.length} potential follows`);
      console.log(`Top 5 scores:`, results.slice(0, 5).map(r => r.score));

      return results;
    },
    enabled: !!user?.pubkey,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}
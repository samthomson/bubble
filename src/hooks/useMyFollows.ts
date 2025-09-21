import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from './useCurrentUser';

export function useMyFollows() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();

  return useQuery({
    queryKey: ['my-follows', user?.pubkey],
    queryFn: async (c) => {
      if (!user?.pubkey) {
        return new Set<string>();
      }

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);

      const followEvents = await nostr.query([{
        kinds: [3],
        authors: [user.pubkey],
        limit: 1
      }], { signal });

      if (followEvents.length === 0) {
        return new Set<string>();
      }

      // Extract pubkeys from follow list
      const follows = new Set(
        followEvents[0].tags
          .filter(tag => tag[0] === 'p' && tag[1])
          .map(tag => tag[1])
      );

      return follows;
    },
    enabled: !!user?.pubkey,
    staleTime: 5 * 60 * 1000, // 5 minutes - don't refetch too often
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

export function useIsFollowing(pubkey: string) {
  const { data: follows } = useMyFollows();
  return follows?.has(pubkey) ?? false;
}
import { useNostr } from '@nostrify/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from './useCurrentUser';
import { useNostrPublish } from './useNostrPublish';

export function useFollowUser() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (pubkeyToFollow: string) => {
      if (!user?.pubkey) {
        throw new Error('User must be logged in to follow');
      }

      // Get current follow list
      const currentFollowEvents = await nostr.query([{
        kinds: [3],
        authors: [user.pubkey],
        limit: 1
      }]);

      // Extract current follows, preserving relay URLs and petnames
      const currentTags = currentFollowEvents[0]?.tags
        .filter(tag => tag[0] === 'p' && tag[1]) || [];

      // Check if already following
      const alreadyFollowing = currentTags.some(tag => tag[1] === pubkeyToFollow);
      if (alreadyFollowing) {
        throw new Error('Already following this user');
      }

      // Add new follow
      const newTags = [...currentTags, ['p', pubkeyToFollow]];

      // Publish updated follow list
      await publishEvent({
        kind: 3,
        content: '',
        tags: newTags
      });

      return pubkeyToFollow;
    },
    onSuccess: () => {
      // Invalidate follow-related queries
      queryClient.invalidateQueries({ queryKey: ['network-discovery'] });
      queryClient.invalidateQueries({ queryKey: ['my-follows'] });
    },
  });
}

export function useUnfollowUser() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (pubkeyToUnfollow: string) => {
      if (!user?.pubkey) {
        throw new Error('User must be logged in to unfollow');
      }

      // Get current follow list
      const currentFollowEvents = await nostr.query([{
        kinds: [3],
        authors: [user.pubkey],
        limit: 1
      }]);

      // Extract current follows, preserving relay URLs and petnames
      const currentTags = currentFollowEvents[0]?.tags
        .filter(tag => tag[0] === 'p' && tag[1]) || [];

      // Remove the user we want to unfollow
      const newTags = currentTags.filter(tag => tag[1] !== pubkeyToUnfollow);

      // Publish updated follow list
      await publishEvent({
        kind: 3,
        content: '',
        tags: newTags
      });

      return pubkeyToUnfollow;
    },
    onSuccess: () => {
      // Invalidate follow-related queries
      queryClient.invalidateQueries({ queryKey: ['network-discovery'] });
      queryClient.invalidateQueries({ queryKey: ['my-follows'] });
    },
  });
}
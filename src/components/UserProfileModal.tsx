import { useAuthor } from '@/hooks/useAuthor';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useFollowUser } from '@/hooks/useFollowUser';
import { useIsFollowing } from '@/hooks/useMyFollows';
import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import { genUserName } from '@/lib/genUserName';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { NoteContent } from '@/components/NoteContent';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ExternalLink, Calendar, MapPin, Globe, Zap } from 'lucide-react';
import { useState } from 'react';
import type { NostrEvent } from '@nostrify/nostrify';

interface UserProfileModalProps {
  pubkey: string;
  isOpen: boolean;
  onClose: () => void;
  onFollow?: () => void;
}

export function UserProfileModal({ pubkey, isOpen, onClose, onFollow }: UserProfileModalProps) {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();
  const author = useAuthor(pubkey);
  const { mutate: followUser, isPending: isFollowing } = useFollowUser();
  const isAlreadyFollowing = useIsFollowing(pubkey);
  const [justFollowed, setJustFollowed] = useState(false);

  // Fetch recent notes
  const { data: recentNotes, isLoading: notesLoading } = useQuery({
    queryKey: ['user-notes', pubkey],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(10000)]);
      
      const events = await nostr.query([{
        kinds: [1], // Text notes
        authors: [pubkey],
        limit: 10
      }], { signal });

      return events.sort((a, b) => b.created_at - a.created_at);
    },
    enabled: isOpen && !!pubkey,
    staleTime: 60 * 1000, // 1 minute
  });

  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(pubkey);
  const userName = metadata?.name || genUserName(pubkey);
  const bio = metadata?.about;
  const profileImage = metadata?.picture;
  const bannerImage = metadata?.banner;
  const website = metadata?.website;
  const nip05 = metadata?.nip05;
  const lud16 = metadata?.lud16;

  const handleFollow = () => {
    followUser(pubkey, {
      onSuccess: () => {
        setJustFollowed(true);
        onFollow?.();
      },
      onError: (error) => {
        console.error('Error following user:', error);
      }
    });
  };

  const isFollowed = isAlreadyFollowing || justFollowed;

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] p-0">
        <div className="flex flex-col h-full">
          {/* Header with banner and profile */}
          <div className="relative">
            {bannerImage && (
              <div 
                className="h-32 bg-cover bg-center"
                style={{ backgroundImage: `url(${bannerImage})` }}
              />
            )}
            <div className={`p-6 ${bannerImage ? '-mt-16 relative z-10' : ''}`}>
              <div className="flex items-start space-x-4">
                <Avatar className={`h-16 w-16 ${bannerImage ? 'border-4 border-background' : ''}`}>
                  <AvatarImage src={profileImage} alt={displayName} />
                  <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <DialogHeader className="p-0">
                        <DialogTitle className="text-xl font-bold">{displayName}</DialogTitle>
                      </DialogHeader>
                      {userName !== displayName && (
                        <p className="text-muted-foreground">@{userName}</p>
                      )}
                      {nip05 && (
                        <div className="flex items-center space-x-1 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            ✓ {nip05}
                          </Badge>
                        </div>
                      )}
                    </div>
                    {user && pubkey !== user.pubkey && (
                      <Button
                        onClick={handleFollow}
                        disabled={isFollowing || isFollowed}
                        variant={isFollowed ? "outline" : "default"}
                        size="sm"
                      >
                        {isFollowed ? 'Following' : isFollowing ? 'Following...' : 'Follow'}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bio and metadata */}
              <div className="mt-4 space-y-3">
                {bio && (
                  <p className="text-sm leading-relaxed">{bio}</p>
                )}
                
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {website && (
                    <a 
                      href={website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center space-x-1 hover:text-foreground transition-colors"
                    >
                      <Globe className="h-3 w-3" />
                      <span>{website.replace(/^https?:\/\//, '')}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {lud16 && (
                    <div className="flex items-center space-x-1">
                      <Zap className="h-3 w-3" />
                      <span>{lud16}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Notes */}
          <div className="flex-1 px-6 pb-6">
            <h3 className="font-semibold mb-3">Recent Notes</h3>
            <ScrollArea className="h-64">
              {notesLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }, (_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-4/5" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : !recentNotes || recentNotes.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">No recent notes found</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {recentNotes.map((note) => (
                    <Card key={note.id} className="hover:shadow-sm transition-shadow">
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <NoteContent event={note} className="text-sm" />
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3" />
                              <span>{formatDate(note.created_at)}</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
import { useAuthor } from '@/hooks/useAuthor';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useFollowUser } from '@/hooks/useFollowUser';
import { genUserName } from '@/lib/genUserName';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';
import { useState } from 'react';

interface DiscoveredPersonProps {
  pubkey: string;
  score: number;
  mutualConnections: string[];
  onFollow?: () => void;
}

export function DiscoveredPerson({ pubkey, score, mutualConnections, onFollow }: DiscoveredPersonProps) {
  const author = useAuthor(pubkey);
  const { user } = useCurrentUser();
  const { mutate: followUser, isPending: isFollowing } = useFollowUser();
  const [isFollowed, setIsFollowed] = useState(false);

  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(pubkey);
  const userName = metadata?.name || genUserName(pubkey);
  const bio = metadata?.about;
  const profileImage = metadata?.picture;

  const handleFollow = () => {
    followUser(pubkey, {
      onSuccess: () => {
        setIsFollowed(true);
        onFollow?.();
      },
      onError: (error) => {
        console.error('Error following user:', error);
      }
    });
  };

  // Get first few mutual connections for display
  const displayMutuals = mutualConnections.slice(0, 3);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={profileImage} alt={displayName} />
              <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-lg truncate">{displayName}</h3>
              {userName !== displayName && (
                <p className="text-sm text-muted-foreground truncate">@{userName}</p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="flex items-center space-x-1">
              <Users className="h-3 w-3" />
              <span>{score}</span>
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {bio && (
          <p className="text-sm text-muted-foreground line-clamp-3">{bio}</p>
        )}

        <div>
          <p className="text-xs text-muted-foreground mb-2">
            Followed by {score} {score === 1 ? 'person' : 'people'} you follow
          </p>
          <div className="flex flex-wrap gap-1">
            {displayMutuals.map((mutualPubkey) => (
              <MutualConnection key={mutualPubkey} pubkey={mutualPubkey} />
            ))}
            {mutualConnections.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{mutualConnections.length - 3} more
              </Badge>
            )}
          </div>
        </div>

        <Button
          onClick={handleFollow}
          disabled={isFollowing || isFollowed || !user}
          className="w-full"
          variant={isFollowed ? "outline" : "default"}
        >
          {isFollowed ? 'Following' : isFollowing ? 'Following...' : 'Follow'}
        </Button>
      </CardContent>
    </Card>
  );
}

function MutualConnection({ pubkey }: { pubkey: string }) {
  const author = useAuthor(pubkey);
  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(pubkey);

  return (
    <Badge variant="outline" className="text-xs">
      {displayName.length > 15 ? `${displayName.slice(0, 15)}...` : displayName}
    </Badge>
  );
}
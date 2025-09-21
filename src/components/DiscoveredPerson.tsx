import { useAuthor } from '@/hooks/useAuthor';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useFollowUser } from '@/hooks/useFollowUser';
import { useIsFollowing } from '@/hooks/useMyFollows';
import { genUserName } from '@/lib/genUserName';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { UserProfileModal } from '@/components/UserProfileModal';
import { Users, ChevronDown, Eye } from 'lucide-react';
import { useState } from 'react';

interface DiscoveredPersonProps {
  pubkey: string;
  score: number;
  mutualConnections: string[];
  connectionsByLevel: Record<number, string[]>;
  onFollow?: () => void;
}

export function DiscoveredPerson({ pubkey, score, mutualConnections, connectionsByLevel, onFollow }: DiscoveredPersonProps) {
  const author = useAuthor(pubkey);
  const { user } = useCurrentUser();
  const { mutate: followUser, isPending: isFollowing } = useFollowUser();
  const isAlreadyFollowing = useIsFollowing(pubkey);
  const [justFollowed, setJustFollowed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(pubkey);
  const userName = metadata?.name || genUserName(pubkey);
  const bio = metadata?.about;
  const profileImage = metadata?.picture;

  const handleFollow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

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

  // Get first few mutual connections for display
  const displayMutuals = mutualConnections.slice(0, 3);

  return (
    <Card className="hover:shadow-md transition-shadow w-full h-fit">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            <Avatar className="h-12 w-12 flex-shrink-0">
              <AvatarImage src={profileImage} alt={displayName} />
              <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-base truncate" title={displayName}>{displayName}</h3>
              {userName !== displayName && (
                <p className="text-xs text-muted-foreground truncate" title={`@${userName}`}>@{userName}</p>
              )}
            </div>
          </div>
          <div className="flex items-center flex-shrink-0">
            <Badge variant="secondary" className="flex items-center space-x-1 text-xs">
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

        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger className="w-full text-left">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Followed by {score} {score === 1 ? 'person' : 'people'} in your network
              </p>
              <ChevronDown className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
            </div>
          </CollapsibleTrigger>

          <CollapsibleContent className="space-y-3 mt-2">
            {Object.entries(connectionsByLevel)
              .sort(([a], [b]) => parseInt(a) - parseInt(b))
              .map(([level, connections]) => (
                <div key={level} className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Level {level} ({connections.length} {connections.length === 1 ? 'connection' : 'connections'}):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {connections.slice(0, 5).map((mutualPubkey) => (
                      <MutualConnection key={mutualPubkey} pubkey={mutualPubkey} showAvatar />
                    ))}
                    {connections.length > 5 && (
                      <Badge variant="outline" className="text-xs">
                        +{connections.length - 5} more
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
          </CollapsibleContent>

          {!isExpanded && (
            <div className="flex flex-wrap gap-1 mt-2">
              {displayMutuals.map((mutualPubkey) => (
                <MutualConnection key={mutualPubkey} pubkey={mutualPubkey} />
              ))}
              {mutualConnections.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{mutualConnections.length - 3} more
                </Badge>
              )}
            </div>
          )}
        </Collapsible>

        <div className="flex space-x-2">
          <Button
            onClick={() => setShowModal(true)}
            variant="outline"
            className="flex-1"
          >
            <Eye className="mr-2 h-4 w-4" />
            View
          </Button>
          <Button
            onClick={handleFollow}
            disabled={isFollowing || isFollowed || !user}
            className="flex-1"
            variant={isFollowed ? "outline" : "default"}
            type="button"
          >
            {isFollowed ? 'Following' : isFollowing ? 'Following...' : 'Follow'}
          </Button>
        </div>

        <UserProfileModal
          pubkey={pubkey}
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onFollow={() => {
            setJustFollowed(true);
            onFollow?.();
          }}
        />
      </CardContent>
    </Card>
  );
}

function MutualConnection({ pubkey, showAvatar = false }: { pubkey: string; showAvatar?: boolean }) {
  const author = useAuthor(pubkey);
  const metadata = author.data?.metadata;
  const displayName = metadata?.display_name || metadata?.name || genUserName(pubkey);
  const profileImage = metadata?.picture;

  if (showAvatar) {
    return (
      <div className="flex items-center space-x-1 text-xs min-w-0">
        <Avatar className="h-5 w-5 flex-shrink-0">
          <AvatarImage src={profileImage} alt={displayName} />
          <AvatarFallback className="text-xs">{displayName.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <span className="truncate" title={displayName}>
          {displayName.length > 12 ? `${displayName.slice(0, 12)}...` : displayName}
        </span>
      </div>
    );
  }

  return (
    <Badge variant="outline" className="text-xs truncate max-w-20" title={displayName}>
      {displayName.length > 12 ? `${displayName.slice(0, 12)}...` : displayName}
    </Badge>
  );
}
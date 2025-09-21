import { useSeoMeta } from '@unhead/react';
import { useNetworkDiscovery } from '@/hooks/useNetworkDiscovery';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { DiscoveredPerson } from '@/components/DiscoveredPerson';
import { LoginArea } from '@/components/auth/LoginArea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { RelaySelector } from '@/components/RelaySelector';
import { Search, Users, Network, RefreshCw } from 'lucide-react';
import { useState } from 'react';

const Discovery = () => {
  const { user } = useCurrentUser();
  const [depth, setDepth] = useState(3);
  const { data: discoveries, isLoading, error, refetch, isFetching } = useNetworkDiscovery(depth);

  useSeoMeta({
    title: 'Discover People - Nostr Discovery',
    description: 'Discover new people to follow based on your network connections.',
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-6">
              <div className="space-y-2">
                <h1 className="text-4xl font-bold tracking-tight">Discover People</h1>
                <p className="text-xl text-muted-foreground">
                  Find new people to follow based on your network connections
                </p>
              </div>
              
              <Card className="max-w-md mx-auto">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Network className="h-5 w-5" />
                    <span>Sign in to start discovering</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Sign in with your Nostr keys to discover people based on who your follows are following.
                  </p>
                  <LoginArea className="w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight flex items-center justify-center space-x-3">
                <Search className="h-8 w-8" />
                <span>Discover People</span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Find new people to follow based on your network connections. 
                People with higher scores are followed by more people you follow.
              </p>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium">Network Depth:</span>
                {[2, 3, 4].map((d) => (
                  <Button
                    key={d}
                    variant={depth === d ? "default" : "outline"}
                    size="sm"
                    onClick={() => setDepth(d)}
                    disabled={isLoading || isFetching}
                  >
                    {d} levels
                  </Button>
                ))}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isLoading || isFetching}
                className="flex items-center space-x-2"
              >
                <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </Button>
            </div>

            <div className="text-center">
              <RelaySelector className="inline-flex" />
            </div>
          </div>

          {/* Content */}
          {isLoading ? (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="flex items-center justify-center space-x-2">
                  <RefreshCw className="h-5 w-5 animate-spin" />
                  <span className="text-lg font-medium">Analyzing your network...</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  This may take a moment as we explore {depth} levels deep
                </p>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <Card key={i}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <Skeleton className="h-12 w-12 rounded-full" />
                          <div className="space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-16" />
                          </div>
                        </div>
                        <Skeleton className="h-6 w-12" />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Skeleton className="h-10 w-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-3 w-full" />
                        <div className="flex space-x-1">
                          <Skeleton className="h-5 w-16" />
                          <Skeleton className="h-5 w-12" />
                        </div>
                      </div>
                      <Skeleton className="h-9 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : error ? (
            <Card className="border-destructive">
              <CardContent className="py-8 text-center">
                <div className="space-y-4">
                  <p className="text-destructive">Failed to discover people: {error.message}</p>
                  <Button onClick={() => refetch()} variant="outline">
                    Try Again
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : !discoveries || discoveries.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <div className="max-w-sm mx-auto space-y-4">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground" />
                  <div className="space-y-2">
                    <p className="text-lg font-medium">No discoveries found</p>
                    <p className="text-sm text-muted-foreground">
                      You might not be following anyone yet, or your network might be small. 
                      Try following some people first, or switch to a different relay.
                    </p>
                  </div>
                  <RelaySelector className="w-full" />
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Stats */}
              <div className="text-center">
                <Badge variant="secondary" className="text-base px-4 py-2">
                  Found {discoveries.length} potential follows
                </Badge>
              </div>

              {/* Results Grid */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {discoveries.map((discovery) => (
                  <DiscoveredPerson
                    key={discovery.pubkey}
                    pubkey={discovery.pubkey}
                    score={discovery.score}
                    mutualConnections={discovery.mutualConnections}
                    onFollow={() => {
                      // Refresh the discoveries after following someone
                      setTimeout(() => refetch(), 1000);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Discovery;
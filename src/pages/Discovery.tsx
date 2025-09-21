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
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Search, Users, Network, RefreshCw, Settings } from 'lucide-react';
import { useState } from 'react';

const Discovery = () => {
  const { user } = useCurrentUser();
  const [depth, setDepth] = useState(3);
  const [limit, setLimit] = useState(200);
  const { data: discoveries, isLoading, error, refetch, isFetching, progress } = useNetworkDiscovery(depth, limit);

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
                <span className="text-sm font-medium">Depth:</span>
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

              <div className="flex items-center space-x-2">
                <Settings className="h-4 w-4" />
                <span className="text-sm font-medium">Limit:</span>
                <Input
                  type="number"
                  value={limit}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    if (!isNaN(value) && value > 0) {
                      setLimit(value);
                    }
                  }}
                  className="w-24"
                  min="1"
                  step="1"
                />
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

            <div className="text-center space-y-2">
              <RelaySelector className="inline-flex" />
              <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
                💡 If you only see Level 1 connections, try switching to a different relay.
                Some relays have better coverage of follow lists for network discovery.
              </p>
            </div>
          </div>

          {/* Progress Display */}
          {(isLoading || isFetching) && progress && (
            <Card>
              <CardContent className="py-6">
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-2 mb-2">
                      <RefreshCw className="h-5 w-5 animate-spin" />
                      <span className="text-lg font-medium">Analyzing your network...</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">{progress.status}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Level {progress.currentLevel} of {progress.totalLevels}</span>
                      <span>{Math.round((progress.currentLevel / progress.totalLevels) * 100)}%</span>
                    </div>
                    <Progress value={(progress.currentLevel / progress.totalLevels) * 100} className="w-full" />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-primary">{progress.profilesAtLevel}</p>
                      <p className="text-xs text-muted-foreground">Profiles this level</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-primary">{progress.totalProfilesProcessed}</p>
                      <p className="text-xs text-muted-foreground">Total processed</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-primary">{progress.discoveredSoFar}</p>
                      <p className="text-xs text-muted-foreground">Discovered so far</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-primary">{limit}</p>
                      <p className="text-xs text-muted-foreground">Result limit</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Content */}
          {isLoading || isFetching ? (
            <div className="space-y-6">
              <div className="grid gap-4" style={{
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gridAutoRows: 'min-content'
              }}>
                {Array.from({ length: 8 }, (_, i) => (
                  <Card key={i}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center space-x-3 min-w-0 flex-1">
                          <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
                          <div className="space-y-2 flex-1 min-w-0">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-3 w-3/4" />
                          </div>
                        </div>
                        <Skeleton className="h-6 w-12 flex-shrink-0" />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Skeleton className="h-16 w-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-3 w-full" />
                        <div className="flex space-x-1">
                          <Skeleton className="h-5 w-16" />
                          <Skeleton className="h-5 w-12" />
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Skeleton className="h-9 flex-1" />
                        <Skeleton className="h-9 flex-1" />
                      </div>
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
              <div className="text-center space-y-2">
                <Badge variant="secondary" className="text-base px-4 py-2">
                  Found {discoveries.length} potential follows
                </Badge>
                {discoveries.length === limit && (
                  <p className="text-sm text-muted-foreground">
                    Showing top {limit} results. Increase limit to see more.
                  </p>
                )}
              </div>

              {/* Results Auto Grid */}
              <div className="grid gap-4" style={{
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gridAutoRows: 'min-content'
              }}>
                {discoveries.map((discovery) => (
                  <DiscoveredPerson
                    key={discovery.pubkey}
                    pubkey={discovery.pubkey}
                    score={discovery.score}
                    mutualConnections={discovery.mutualConnections}
                    connectionsByLevel={discovery.connectionsByLevel}
                    onFollow={() => {
                      // Don't refetch immediately - let user continue browsing
                      // The follow state will update automatically via the follow hooks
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
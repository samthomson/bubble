import { useSeoMeta } from '@unhead/react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { LoginArea } from '@/components/auth/LoginArea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Network, Users, Search, ArrowRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

const Index = () => {
  const { user } = useCurrentUser();

  useSeoMeta({
    title: 'Nostr Discovery - Find Your Network',
    description: 'Discover new people to follow on Nostr based on your network connections. Find those hidden gems in your extended social graph.',
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <Badge variant="secondary" className="text-sm px-3 py-1">
              Powered by Nostr Protocol
            </Badge>
            <h1 className="text-5xl font-bold tracking-tight">
              Discover Your{' '}
              <span className="text-primary">Hidden Network</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Find amazing people to follow based on who your network follows.
              Uncover hidden connections and expand your Nostr experience.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {user ? (
              <Button asChild size="lg" className="text-lg px-8">
                <Link to="/discovery">
                  <Search className="mr-2 h-5 w-5" />
                  Start Discovering
                </Link>
              </Button>
            ) : (
              <LoginArea className="max-w-60" />
            )}
            <Button variant="outline" size="lg" className="text-lg px-8" asChild>
              <a href="https://soapbox.pub/mkstack" target="_blank" rel="noopener noreferrer">
                Vibed with MKStack
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-4 mb-12">
              <h2 className="text-3xl font-bold">How It Works</h2>
              <p className="text-lg text-muted-foreground">
                Our algorithm analyzes your network to surface the most relevant people
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <Card>
                <CardHeader>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Analyze Your Network</CardTitle>
                  <CardDescription>
                    We start by looking at who you follow on Nostr
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    The algorithm examines your follow list and maps your direct connections
                    across the Nostr network.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                    <Network className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Explore Connections</CardTitle>
                  <CardDescription>
                    Then we look at who your follows are following
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    We go 2-4 levels deep into your network, discovering people who are
                    connected to your social graph but not directly followed by you.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                    <Zap className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Rank by Relevance</CardTitle>
                  <CardDescription>
                    We score people by mutual connections
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    People followed by more of your connections get higher scores,
                    helping you find the most relevant accounts to follow.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-4 mb-12">
              <h2 className="text-3xl font-bold">Why Use Discovery?</h2>
              <p className="text-lg text-muted-foreground">
                Find your people faster and build meaningful connections
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-xl font-semibold">🎯 Targeted Recommendations</h3>
                <p className="text-muted-foreground">
                  Instead of random suggestions, discover people who are already trusted
                  by your network. Quality over quantity.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-semibold">🕸️ Network Effects</h3>
                <p className="text-muted-foreground">
                  Leverage the wisdom of crowds. When multiple people you follow also
                  follow someone, they're probably worth knowing.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-semibold">🔍 Deep Discovery</h3>
                <p className="text-muted-foreground">
                  Go beyond first-degree connections. Find interesting people 2, 3,
                  or even 4 levels deep in your network.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-semibold">⚡ Nostr Native</h3>
                <p className="text-muted-foreground">
                  Built specifically for Nostr's decentralized architecture.
                  Works across relays and respects your privacy.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      {!user && (
        <div className="bg-primary/5 py-16">
          <div className="container mx-auto px-4 text-center">
            <div className="max-w-2xl mx-auto space-y-6">
              <h2 className="text-3xl font-bold">Ready to Explore?</h2>
              <p className="text-lg text-muted-foreground">
                Sign in with your Nostr keys to start discovering amazing people in your network
              </p>
              <LoginArea className="max-w-60 mx-auto" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;

# Nostr Discovery

A Nostr client for discovering new people to follow based on your network connections.

## How It Works

The app analyzes your follow network to surface people you might want to follow based on mutual connections. People with higher scores are followed by more people in your network.

### Network Discovery Algorithm

1. **Level 1**: Your direct follows (people you follow)
2. **Level 2**: People followed by your Level 1 connections  
3. **Level 3**: People followed by your Level 2 connections
4. **Level 4**: People followed by your Level 3 connections

The algorithm explores 2-4 levels deep and scores discovered people by how many mutual connections they have.

## Nostr Protocol Usage

### NIPs Implemented

- **NIP-01**: Basic protocol (events, signatures, keys)
- **NIP-02**: Follow Lists (kind 3 events)
- **NIP-19**: Bech32-encoded entities (npub, note, naddr, nevent, nprofile)
- **NIP-07**: Browser extension signer interface

### Event Kinds Used

- **Kind 3**: Follow Lists (Contact Lists)
  - Used to discover your network and connections
  - Updated when you follow/unfollow someone

### Events We Publish

The app only publishes events in **one scenario**:

#### Following Someone (Kind 3)

When you click "Follow" on a user:

1. **Fetches your current follow list** (kind 3 event)
2. **Adds the new user** to your follow list tags
3. **Publishes updated follow list** with new user included

**Event Structure:**
```json
{
  "kind": 3,
  "content": "",
  "tags": [
    ["p", "pubkey1", "", ""],
    ["p", "pubkey2", "", ""],
    ["p", "new_user_pubkey", "", ""]
  ]
}
```

### Events We Query

#### Discovery Process

**Your Follow List:**
```javascript
{ kinds: [3], authors: [your_pubkey], limit: 1 }
```

**Network Follow Lists:**
```javascript
{ kinds: [3], authors: [array_of_pubkeys], limit: N }
```

**User Profiles:**
```javascript
{ kinds: [0], authors: [pubkey], limit: 1 }
```

**Recent Notes (in profile modal):**
```javascript
{ kinds: [1], authors: [pubkey], limit: 10 }
```

### Data Flow

1. **Login**: Uses NIP-07 browser extension (Alby, nos2x, etc.)
2. **Discover**: Queries kind 3 events to map your network
3. **Follow**: Publishes updated kind 3 event with new follow
4. **Profile**: Queries kind 0 (metadata) and kind 1 (notes) for user details

### Privacy & Permissions

- **Read-only by default**: App only reads public data
- **Writes only when following**: Requires signature for kind 3 events
- **No private key access**: Uses browser extension signer interface
- **Your choice**: You control which relays to connect to

### Relay Requirements

Different relays have different data coverage. For best results:

- **Popular relays** (relay.damus.io, relay.primal.net) have better follow list coverage
- **Specialized relays** may have different user bases
- **Try multiple relays** if discovery only shows Level 1 connections

## Technical Notes

- **Efficient querying**: Combines multiple authors in single queries
- **Level tracking**: Tracks which level each connection comes from
- **Caching**: Uses React Query for smart data caching and updates
- **Real-time updates**: Follow state updates immediately without page refresh
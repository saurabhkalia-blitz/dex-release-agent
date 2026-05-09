// Channel routing — maps Slack channel IDs to the chain they're "about".
//
// Behaviour:
//   - If SLACK_CHANNEL_TEST is set, the bot ONLY listens there. Safe sandbox.
//     Chain for messages is whatever Claude guesses (fallback: blackhole).
//   - Otherwise, the bot listens to SLACK_CHANNEL_BLACKHOLE and
//     SLACK_CHANNEL_SUPERNOVA and tags every message with that channel's chain.
//   - Release lists + porting nudges get posted to SLACK_CHANNEL_RELEASES if
//     set, otherwise back to the chain-specific channel.

type Chain = "blackhole" | "supernova";
type ChannelRole = "test" | "blackhole" | "supernova";

export type ChannelContext = {
  channelId: string;
  role: ChannelRole;
  // Chain inferred purely from which channel the message came in. For the
  // test channel this is null — fall back to Claude's guess.
  chain: Chain | null;
};

function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

export function isTestMode(): boolean {
  return Boolean(env("SLACK_CHANNEL_TEST"));
}

export function resolveChannel(channelId: string): ChannelContext | null {
  const test = env("SLACK_CHANNEL_TEST");
  if (test) {
    return channelId === test
      ? { channelId, role: "test", chain: null }
      : null; // In test mode, ignore everything else
  }
  if (channelId === env("SLACK_CHANNEL_BLACKHOLE")) {
    return { channelId, role: "blackhole", chain: "blackhole" };
  }
  if (channelId === env("SLACK_CHANNEL_SUPERNOVA")) {
    return { channelId, role: "supernova", chain: "supernova" };
  }
  return null;
}

// Where release summaries / porting nudges should go. Falls back to the
// Blackhole channel (where most porting conversations start) or the test
// channel when in test mode.
export function releaseChannelId(): string | undefined {
  return (
    env("SLACK_CHANNEL_RELEASES") ??
    env("SLACK_CHANNEL_TEST") ??
    env("SLACK_CHANNEL_BLACKHOLE") ??
    env("SLACK_CHANNEL_SUPERNOVA")
  );
}

export function allListeningChannelIds(): string[] {
  if (isTestMode()) {
    return [env("SLACK_CHANNEL_TEST")!];
  }
  return [env("SLACK_CHANNEL_BLACKHOLE"), env("SLACK_CHANNEL_SUPERNOVA")].filter(
    (x): x is string => Boolean(x),
  );
}

/**
 * WebRTC ICE servers handed to the browser for voice/video calls.
 * STUN is enough on simple networks; mobile carriers and corporate Wi-Fi need
 * a TURN relay. Configure one (e.g. coturn, Twilio, Metered, Cloudflare) with:
 *   TURN_URLS        comma-separated, e.g. turn:turn.example.com:3478,turns:turn.example.com:5349
 *   TURN_USERNAME
 *   TURN_CREDENTIAL
 */
export interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

const DEFAULT_STUN = ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"];

export const getIceServers = (): IceServer[] => {
  const servers: IceServer[] = [{ urls: DEFAULT_STUN }];
  const turnUrls = (process.env.TURN_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter((url) => /^turns?:/i.test(url));

  if (turnUrls.length && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
    servers.push({ urls: turnUrls, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
  }
  return servers;
};

export const hasTurnServer = (): boolean => getIceServers().length > 1;

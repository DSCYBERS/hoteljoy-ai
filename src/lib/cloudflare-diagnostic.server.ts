export type CloudflareDiagnostic = {
  hostname: string;
  checkedAt: string;
  dnsResolved: boolean;
  cloudflareNameservers: boolean;
  cloudflareHttpEdge: boolean;
  httpsReachable: boolean;
  active: boolean;
  nameservers: string[];
  rayId?: string;
  error?: string;
};

type DnsAnswer = { data?: string };

async function dnsAnswers(hostname: string, type: "NS" | "TXT") {
  const response = await fetch(
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
    { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5_000) },
  );
  if (!response.ok) throw new Error(`DNS lookup returned ${response.status}`);
  const body = await response.json() as { Answer?: DnsAnswer[] };
  return (body.Answer ?? []).flatMap((answer) => answer.data ? [answer.data.replace(/^"|"$/g, "")] : []);
}

export async function diagnoseCloudflare(hostname: string): Promise<CloudflareDiagnostic> {
  const checkedAt = new Date().toISOString();
  try {
    const nameservers = await dnsAnswers(hostname, "NS");
    const cloudflareNameservers = nameservers.some((ns) => ns.toLowerCase().includes("cloudflare.com"));
    let httpsReachable = false;
    let cloudflareHttpEdge = false;
    let rayId: string | undefined;
    try {
      const response = await fetch(`https://${hostname}/`, {
        method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(7_000),
        headers: { "user-agent": "AI-Hotel-OS-Cloudflare-Diagnostic/1.0" },
      });
      httpsReachable = true;
      rayId = response.headers.get("cf-ray") ?? undefined;
      cloudflareHttpEdge = Boolean(rayId || response.headers.get("cf-cache-status"));
    } catch {
      // The DNS evidence remains useful even when the origin is unreachable.
    }
    return { hostname, checkedAt, dnsResolved: nameservers.length > 0, cloudflareNameservers,
      cloudflareHttpEdge, httpsReachable, active: cloudflareNameservers && cloudflareHttpEdge,
      nameservers, rayId };
  } catch (error) {
    return { hostname, checkedAt, dnsResolved: false, cloudflareNameservers: false,
      cloudflareHttpEdge: false, httpsReachable: false, active: false, nameservers: [],
      error: error instanceof Error ? error.message : String(error) };
  }
}

export async function readVerificationTxt(name: string) {
  return dnsAnswers(name, "TXT");
}

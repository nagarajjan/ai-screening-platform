import type { CampaignBlueprint } from '@/components/ScreeningRunner';

// Encode a custom campaign blueprint into a URL-safe base64 string (browser-safe UTF-8)
export function encodePortableCampaign(campaign: CampaignBlueprint): string {
  try {
    const json = JSON.stringify(campaign);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodePortableCampaign(encoded: string): CampaignBlueprint | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (parsed && parsed.title && parsed.insight_criteria) {
      return parsed as CampaignBlueprint;
    }
    return null;
  } catch {
    return null;
  }
}

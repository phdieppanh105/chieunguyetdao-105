export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    candidate = parts[0] ?? null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      candidate = parsed.searchParams.get('v');
    } else {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'v') {
        candidate = parts[1] ?? null;
      }
    }
  }

  if (!candidate) return null;
  return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
}

export function normalizeYouTubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export async function fetchYouTubeMetadata(
  videoId: string,
): Promise<{title: string; artist: string}> {
  const res = await fetch(`/api/youtube/oembed?videoId=${encodeURIComponent(videoId)}`);
  if (!res.ok) {
    throw new Error('Không thể lấy tên gốc bài nhạc từ đường dẫn YouTube này.');
  }
  const data = (await res.json()) as {title?: string; author_name?: string};
  return {
    title: data.title?.trim() || `YouTube Track (${videoId})`,
    artist: data.author_name?.trim() || 'YouTube',
  };
}
